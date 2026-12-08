import os
from contextlib import asynccontextmanager
from datetime import date
from typing import Literal
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict
from .db import ROOT, connect, init_db, subject_id, SELECT_TASKS, as_task

class TaskInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(min_length=3, max_length=100)
    subject: str = Field(min_length=2, max_length=80)
    date: date
    priority: Literal['urgent', 'progress', 'plan'] = 'plan'
    done: bool = False

class TaskOutput(TaskInput):
    id: int
    subject_id: int

@asynccontextmanager
async def lifespan(app):
    init_db()
    yield

app = FastAPI(title='CampusFlow API', version='1.0', lifespan=lifespan)
app.add_middleware(CORSMiddleware,
    allow_origins=[x.strip() for x in os.getenv('CORS_ORIGINS','http://localhost:5500,http://127.0.0.1:5500').split(',') if x.strip()],
    allow_methods=['GET','POST','PUT','DELETE','OPTIONS'], allow_headers=['Content-Type'])

def get_task(db, task_id):
    row = db.execute(SELECT_TASKS + ' WHERE tasks.id=?', (task_id,)).fetchone()
    if row is None:
        raise HTTPException(404, 'Задача не найдена')
    return as_task(row)

@app.get('/api/tasks', response_model=list[TaskOutput])
def list_tasks():
    with connect() as db:
        return [as_task(row) for row in db.execute(SELECT_TASKS + ' ORDER BY tasks.date,tasks.id')]

@app.get('/api/tasks/{task_id}', response_model=TaskOutput)
def read_task(task_id: int):
    with connect() as db:
        return get_task(db, task_id)

@app.post('/api/tasks', response_model=TaskOutput, status_code=201)
def create_task(task: TaskInput):
    with connect() as db:
        sid = subject_id(db, task.subject)
        cur = db.execute('INSERT INTO tasks(name,subject_id,date,priority,done) VALUES (?,?,?,?,?)',
                         (task.name,sid,task.date.isoformat(),task.priority,int(task.done)))
        return get_task(db, cur.lastrowid)

@app.put('/api/tasks/{task_id}', response_model=TaskOutput)
def update_task(task_id: int, task: TaskInput):
    with connect() as db:
        get_task(db, task_id)
        sid = subject_id(db, task.subject)
        db.execute('UPDATE tasks SET name=?,subject_id=?,date=?,priority=?,done=? WHERE id=?',
                   (task.name,sid,task.date.isoformat(),task.priority,int(task.done),task_id))
        return get_task(db, task_id)

@app.delete('/api/tasks/{task_id}', status_code=204)
def delete_task(task_id: int):
    with connect() as db:
        get_task(db, task_id)
        db.execute('DELETE FROM tasks WHERE id=?', (task_id,))
    return Response(status_code=204)

@app.get('/api/subjects')
def list_subjects():
    with connect() as db:
        return [dict(row) for row in db.execute('SELECT id,name FROM subjects ORDER BY name')]

@app.get('/api/health')
def health():
    with connect() as db:
        db.execute('SELECT 1').fetchone()
    return {'status': 'ok'}

app.mount('/', StaticFiles(directory=ROOT / 'frontend', html=True), name='frontend')
