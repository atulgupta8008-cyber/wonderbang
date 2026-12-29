import asyncio
import hmac
import json
import os
import time

from fastapi import Depends, FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from contextlib import asynccontextmanager

import skills.physics_ops as physics_ops
import skills.professor_ops as professor_ops
import skills.architect_ops as architect_ops

UNAVAILABLE_MESSAGE = "I couldn't reach the AI just now. Please send that again in a moment."
MAX_PARALLEL_COMMANDS = 8
DEFAULT_ALLOWED_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("JARVIS_ALLOWED_ORIGINS", DEFAULT_ALLOWED_ORIGINS).split(",")
    if origin.strip()
]


class ConnectionManager:
    def __init__(self):
        # Open sockets mapped to the account id they last identified with
        self.active_connections: dict[WebSocket, str | None] = {}

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[websocket] = None

    def identify(self, websocket: WebSocket, user_id: str | None):
        if user_id and websocket in self.active_connections:
            self.active_connections[websocket] = user_id

    def disconnect(self, websocket: WebSocket):
        self.active_connections.pop(websocket, None)

    async def reply(self, websocket: WebSocket, message: dict, user_id: str | None = None):
        """Sends only to the requester. If they reconnected meanwhile, reaches that account's new socket."""
        if websocket in self.active_connections:
            targets = [websocket]
        else:
            targets = [ws for ws, owner in self.active_connections.items() if user_id and owner == user_id]
        for target in targets:
            try:
                await target.send_json(message)
            except Exception:
                pass

manager = ConnectionManager()
# Global queue for handling inputs from any source
input_queue = asyncio.Queue()

SERVER_START_TIME = time.time()

async def render_keepalive_loop():
    """
    Prevents Render Free Tier from spinning down after 15 minutes of inactivity.
    Periodically sends an HTTP GET request to its own external URL every 10 minutes (600s).
    """
    # Wait 30 seconds after server boot before starting keep-alive requests
    await asyncio.sleep(30)
    
    external_url = (
        os.getenv("RENDER_EXTERNAL_URL") 
        or os.getenv("BACKEND_URL") 
        or os.getenv("RENDER_URL")
    )
    
    if external_url:
        clean_ext = external_url.rstrip("/")
        print(f"[KeepAlive] Render auto-pinger active for target: {clean_ext}/health")
    else:
        print("[KeepAlive] Auto-pinger standing by (RENDER_EXTERNAL_URL will activate on Render deployment).")

    while True:
        try:
            target_url = (
                os.getenv("RENDER_EXTERNAL_URL") 
                or os.getenv("BACKEND_URL") 
                or os.getenv("RENDER_URL")
            )
            if target_url:
                clean_url = f"{target_url.rstrip('/')}/health"
                def _ping():
                    import urllib.request
                    req = urllib.request.Request(
                        clean_url, 
                        headers={"User-Agent": "Wonderbang-KeepAlive/3.0"}
                    )
                    with urllib.request.urlopen(req, timeout=15) as resp:
                        return resp.status
                
                status = await asyncio.to_thread(_ping)
                print(f"[KeepAlive] Successfully pinged {clean_url} (HTTP {status}) at {time.strftime('%X')}")
        except Exception as e:
            print(f"[KeepAlive Notice]: {e}")
            
        # Ping every 10 minutes (600 seconds) — safely before Render's 15-minute idle limit (900 seconds)
        await asyncio.sleep(600)

async def cleanup_loop():
    """Periodically cleans up old simulation files to prevent disk space exhaustion."""
    static_dir = os.path.join(os.path.dirname(__file__), "static", "simulations")
    # Immediate cleanup on startup
    try:
        physics_ops.cleanup_old_simulations(static_dir, max_age_seconds=180, max_files=2)
    except Exception as e:
        print(f"Initial cleanup error: {e}")
        
    while True:
        try:
            physics_ops.cleanup_old_simulations(static_dir, max_age_seconds=180, max_files=2)
        except Exception as e:
            print(f"Cleanup error: {e}")
        await asyncio.sleep(20)

async def command_processing_loop():
    """Runs commands from different people side by side, while keeping each connection's own commands in order."""
    turn: dict[WebSocket, asyncio.Lock] = {}
    waiting: dict[WebSocket, int] = {}
    capacity = asyncio.Semaphore(MAX_PARALLEL_COMMANDS)
    running = set()

    async def run(command):
        websocket = command["websocket"]
        lock = turn.setdefault(websocket, asyncio.Lock())
        waiting[websocket] = waiting.get(websocket, 0) + 1
        try:
            async with lock, capacity:
                await handle_command(command)
        except Exception as e:
            print(f"[Command Error]: {e}")
        finally:
            waiting[websocket] -= 1
            if not waiting[websocket]:
                turn.pop(websocket, None)
                waiting.pop(websocket, None)

    while True:
        task = asyncio.create_task(run(await input_queue.get()))
        running.add(task)
        task.add_done_callback(running.discard)


async def handle_command(command: dict):
    user_text = command.get("text", "")
    input_type = command.get("type", "text")

    async def send(message: dict, websocket=command["websocket"], owner=command.get("user_id")):
        await manager.reply(websocket, message, owner)

    # --- PHASE 3 & 4: THE COGNITIVE ROUTER & SESSION MANAGEMENT ---
    if input_type == "professor_fetch_sessions":
        mode = command.get("mode", "professor")
        user_id = command.get("user_id")
        try:
            sessions = await professor_ops.cloud_engine.fetch_all_sessions(mode=mode, user_id=user_id)
            await send({"type": "professor_sessions_loaded", "sessions": sessions, "user_id": user_id, "mode": mode})
        except Exception as e:
            print("Error fetching sessions:", e)
        return
    if input_type == "professor_create_session":
        mode = command.get("mode", "professor")
        user_id = command.get("user_id")
        client_session_id = command.get("session_id")
        try:
            new_id = await professor_ops.cloud_engine.get_or_create_empty_session(mode=mode, user_id=user_id, session_id=client_session_id)
            await send({"type": "professor_session_created", "session_id": new_id, "user_id": user_id, "mode": mode})
            # Auto-refresh sessions list for this user
            sessions = await professor_ops.cloud_engine.fetch_all_sessions(mode=mode, user_id=user_id)
            await send({"type": "professor_sessions_loaded", "sessions": sessions, "user_id": user_id, "mode": mode})
        except Exception as e:
            print("Error creating session:", e)
        return
    if input_type == "professor_delete_session":
        session_id = command.get("session_id")
        mode = command.get("mode", "professor")
        user_id = command.get("user_id")
        if session_id:
            try:
                await professor_ops.cloud_engine.delete_session(session_id)
                sessions = await professor_ops.cloud_engine.fetch_all_sessions(mode=mode, user_id=user_id)
                await send({"type": "professor_sessions_loaded", "sessions": sessions, "user_id": user_id, "mode": mode})
            except Exception as e:
                print("Error deleting session:", e)
        return
    if input_type == "fractal_expand":
        context = command.get("context", "")
        target_var = command.get("target_variable", "")
        parent_id = command.get("parent_id", "")
        node_id = command.get("node_id", "")
        
        try:
            res = await professor_ops.handle_fractal_expand(context, target_var)
            await send({
                "type": "fractal_expanded",
                "parent_id": parent_id,
                "node_id": node_id,
                "target_variable": target_var,
                "equation": res["equation"],
                "explanation": res["explanation"]
            })
        except Exception as e:
            print(f"Error expanding fractal: {e}")
        return
    if input_type == "professor_load_history":
        session_id = command.get("session_id", "default_academic_session")
        user_id = command.get("user_id")
        try:
            history = await professor_ops.cloud_engine.load_professor_session(session_id, user_id=user_id)
            await send({"type": "professor_history_loaded", "history": history, "session_id": session_id, "user_id": user_id})
            media_list = await professor_ops.cloud_engine.fetch_session_media(session_id, user_id=user_id)
            await send({"type": "professor_media_loaded", "session_id": session_id, "media": media_list, "user_id": user_id})
        except Exception:
            pass
        return
    if input_type == "professor_fetch_media":
        session_id = command.get("session_id")
        if session_id:
            try:
                media_list = await professor_ops.cloud_engine.fetch_session_media(session_id)
                await send({"type": "professor_media_loaded", "session_id": session_id, "media": media_list})
            except Exception as e:
                print(f"Error fetching media for {session_id}: {e}")
        return
    if input_type == "professor_delete_media":
        session_id = command.get("session_id")
        media_id = command.get("media_id")
        if session_id and media_id:
            try:
                await professor_ops.cloud_engine.delete_session_media(session_id, media_id)
                media_list = await professor_ops.cloud_engine.fetch_session_media(session_id)
                await send({"type": "professor_media_loaded", "session_id": session_id, "media": media_list})
            except Exception as e:
                print(f"Error deleting media {media_id}: {e}")
        return
    if input_type == "professor_upload_media":
        session_id = command.get("session_id")
        file_obj = command.get("file", {})
        if session_id and file_obj:
            try:
                await professor_ops.cloud_engine.save_session_media(
                    session_id=session_id,
                    name=file_obj.get("name", "document.pdf"),
                    mime=file_obj.get("mime", "application/pdf"),
                    size=file_obj.get("size", 0),
                    base64_data=file_obj.get("data", "")
                )
                media_list = await professor_ops.cloud_engine.fetch_session_media(session_id)
                await send({"type": "professor_media_loaded", "session_id": session_id, "media": media_list})
            except Exception as e:
                print(f"Error uploading media for {session_id}: {e}")
        return
    if input_type == "professor_query":
        
        # Extract user_id and session_id at the TOP so all branches use them
        raw_session_id = command.get("session_id", "default_academic_session")
        session_id = professor_ops.cloud_engine._clean_session_id(raw_session_id)
        user_id = command.get("user_id")
        files_data = command.get("files", [])
        is_deep_research = command.get("deep_research", False)
        
        async def _send_ui_update(payload):
            if payload.get("status") == "stream_chunk":
                await send({
                    "type": "professor_stream_chunk",
                    "chunk": payload.get("chunk", ""),
                    "session_id": session_id,
                    "user_id": user_id
                })
            else:
                await send({
                    "type": "research_status",
                    "status": payload.get("status", ""),
                    "session_id": session_id,
                    "user_id": user_id
                })
        
        try:
            await send({"type": "professor_thinking", "is_thinking": True, "session_id": session_id, "user_id": user_id})
            
            import uuid
            import time
            
            is_architect_mode = command.get("is_architect_mode", False)
            teaching_score = None
            user_profile = command.get("user_profile")
            user_role = command.get("role", "user")

            if is_architect_mode:
                architect_difficulty = command.get("architect_difficulty", "curious_kid")
                chat_response, math_board, diagram_board, simulation_board, teaching_score = await architect_ops.handle_architect_query(
                    session_id, user_text, files_data, difficulty=architect_difficulty, send_ui_update=_send_ui_update,
                    user_id=user_id, role=user_role, user_profile=user_profile
                )
            else:
                is_epiphany_mode = command.get("is_epiphany_mode", False)
                is_collider_mode = command.get("is_collider_mode", False)
                chat_response, math_board, diagram_board, simulation_board = await professor_ops.handle_professor_query(
                    session_id, user_text, files_data, 
                    deep_research=is_deep_research,
                    is_epiphany_mode=is_epiphany_mode,
                    is_collider_mode=is_collider_mode,
                    send_ui_update=_send_ui_update,
                    user_profile=user_profile,
                    role=user_role,
                    user_id=user_id
                )
            
            await send({"type": "professor_thinking", "is_thinking": False, "session_id": session_id, "user_id": user_id})
            
            role = "young_jarvis" if is_architect_mode else "jarvis"
            await send({"type": "professor_chat", "role": role, "message": chat_response, "teaching_score": teaching_score, "session_id": session_id, "user_id": user_id})
            
            if math_board:
                await send({
                    "type": "blackboard_widget",
                    "widget_type": "math",
                    "id": str(uuid.uuid4()),
                    "content": math_board,
                    "session_id": session_id,
                    "user_id": user_id
                })
                
            if diagram_board:
                await send({
                    "type": "blackboard_widget",
                    "widget_type": "diagram",
                    "id": str(uuid.uuid4()),
                    "content": diagram_board,
                    "session_id": session_id,
                    "user_id": user_id
                })
            
            # If a graph was requested, silently route it to The Swarm Physics Engine
            if simulation_board:
                result_url = await physics_ops.simulate_physics(simulation_board)
                if result_url.startswith("http"):
                    await send({
                        "type": "blackboard_widget",
                        "widget_type": "simulation",
                        "id": str(uuid.uuid4()),
                        "content": result_url,
                        "session_id": session_id,
                        "user_id": user_id
                    })
                else:
                    print(f"[Professor Physics Engine Warning]: Simulation generation returned: {result_url}")
                    
            # Refresh sessions list so auto-titling updates the sidebar immediately (ALL branches)
            mode_for_refresh = "architect" if command.get("is_architect_mode") else "professor"
            sessions = await professor_ops.cloud_engine.fetch_all_sessions(mode=mode_for_refresh, user_id=user_id)
            await send({"type": "professor_sessions_loaded", "sessions": sessions, "user_id": user_id, "mode": mode_for_refresh})
                    
        except Exception as e:
            await send({"type": "professor_thinking", "is_thinking": False, "session_id": session_id, "user_id": user_id})
            print(f"[Professor Engine Error]: {e}")
            await send({"type": "professor_chat", "role": "jarvis", "message": UNAVAILABLE_MESSAGE, "session_id": session_id, "user_id": user_id})
            
        return


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create background tasks
    tasks = [
        asyncio.create_task(command_processing_loop()),
        asyncio.create_task(cleanup_loop()),
        asyncio.create_task(render_keepalive_loop()),
    ]
    yield
    # Shutdown: Cancel tasks
    for task in tasks:
        task.cancel()

app = FastAPI(title="Wonderbang API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.api_route("/", methods=["GET", "HEAD"])
@app.api_route("/health", methods=["GET", "HEAD"])
@app.api_route("/api/health", methods=["GET", "HEAD"])
async def health_check():
    uptime_seconds = int(time.time() - SERVER_START_TIME)
    return {
        "status": "online",
        "service": "Wonderbang",
        "uptime_seconds": uptime_seconds,
        "active_websockets": len(manager.active_connections),
        "timestamp": time.time()
    }

# Mount static directory for Physics Engine output
static_dir = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(static_dir, exist_ok=True)
app.mount("/static", StaticFiles(directory=static_dir), name="static")

class FeedbackModel(BaseModel):
    name: str = "Anonymous"
    email: str = "no-reply@example.com"
    topic: str = "General Feedback"
    rating: str = "5 / 5 Stars"
    message: str
    diagnostics: str = ""

@app.post("/api/feedback")
async def submit_feedback(data: FeedbackModel):
    access_key = os.getenv("WEB3FORMS_ACCESS_KEY") or os.getenv("VITE_WEB3FORMS_ACCESS_KEY")
    if not access_key:
        raise HTTPException(status_code=500, detail="Web3Forms access key not configured on server.")
    
    payload = {
        "access_key": access_key,
        "subject": f"[Wonderbang feedback] {data.topic} from {data.name}",
        "from_name": data.name,
        "name": data.name,
        "email": data.email,
        "topic": data.topic,
        "rating": data.rating,
        "message": data.message,
        "diagnostics": data.diagnostics,
        "botcheck": ""
    }
    try:
        import urllib.request
        req = urllib.request.Request(
            "https://api.web3forms.com/submit",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json", "Accept": "application/json"}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            res_body = response.read().decode("utf-8")
            res_json = json.loads(res_body)
            return res_json
    except Exception as e:
        print(f"Error submitting feedback via backend: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# --- ADMIN DASHBOARD API ---
# ADMIN_KEY must be set on the server. Without it, the dashboard stays locked.
def verify_admin(x_admin_key: str = Header(default="")):
    private_key = os.getenv("ADMIN_KEY", "").strip()
    if not private_key or not hmac.compare_digest(x_admin_key.encode(), private_key.encode()):
        raise HTTPException(status_code=403, detail="Invalid admin key")

@app.get("/api/admin/users", dependencies=[Depends(verify_admin)])
async def admin_get_users():
    users = await professor_ops.cloud_engine.admin_fetch_all_users()
    return {"users": users}

@app.get("/api/admin/users/{user_id}/sessions", dependencies=[Depends(verify_admin)])
async def admin_get_user_sessions(user_id: str):
    sessions = await professor_ops.cloud_engine.admin_fetch_user_sessions(user_id)
    return {"sessions": sessions}

@app.get("/api/admin/sessions/{session_id}/messages", dependencies=[Depends(verify_admin)])
async def admin_get_session_messages(session_id: str):
    messages = await professor_ops.cloud_engine.admin_fetch_session_messages(session_id)
    return {"messages": messages}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    origin = websocket.headers.get("origin")
    if origin and ("*" not in ALLOWED_ORIGINS and origin not in ALLOWED_ORIGINS):
        await websocket.close(code=1008)
        return
    await manager.connect(websocket)
    try:
        while True:
            # We receive text commands from the web UI
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                manager.identify(websocket, msg.get("user_id"))
                if msg.get("type") == "professor_query":
                    # Send multimodal professor query to the queue
                    await input_queue.put({
                        "websocket": websocket,
                        "type": "professor_query",
                        "session_id": msg.get("session_id"),
                        "text": msg.get("text", ""),
                        "files": msg.get("files", []),
                        "deep_research": msg.get("deep_research", False),
                        "is_architect_mode": msg.get("is_architect_mode", False),
                        "architect_difficulty": msg.get("architect_difficulty", "curious_kid"),
                        "is_epiphany_mode": msg.get("is_epiphany_mode", False),
                        "is_collider_mode": msg.get("is_collider_mode", False),
                        "user_profile": msg.get("user_profile"),
                        "role": msg.get("role", "user"),
                        "user_id": msg.get("user_id")
                    })
                elif msg.get("type") == "fractal_expand":
                    await input_queue.put({
                        "websocket": websocket,
                        "type": "fractal_expand",
                        "context": msg.get("context", ""),
                        "target_variable": msg.get("target_variable", ""),
                        "parent_id": msg.get("parent_id", ""),
                        "node_id": msg.get("node_id", ""),
                        "user_id": msg.get("user_id")
                    })
                elif msg.get("type") in ["professor_load_history", "professor_fetch_sessions", "professor_create_session", "professor_delete_session", "professor_fetch_media", "professor_delete_media", "professor_upload_media"]:
                    await input_queue.put({
                        "websocket": websocket,
                        "type": msg.get("type"),
                        "session_id": msg.get("session_id"),
                        "mode": msg.get("mode", "professor"),
                        "media_id": msg.get("media_id"),
                        "file": msg.get("file"),
                        "user_id": msg.get("user_id"),
                        "role": msg.get("role", "user")
                    })
            except json.JSONDecodeError:
                pass
            except Exception:
                pass
    except (WebSocketDisconnect, RuntimeError, Exception):
        manager.disconnect(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000)
