import os
import tempfile
import unittest
from pathlib import Path
from fastapi.testclient import TestClient
from backend import db
from backend.main import app

class ApiTest(unittest.TestCase):
    def test_crud(self):
        old = db.DB_PATH
        with tempfile.TemporaryDirectory() as tmp:
            db.DB_PATH = Path(tmp) / 'test.db'
            try:
                with TestClient(app) as client:
                    self.assertEqual(len(client.get('/api/tasks').json()), 8)
                    self.assertEqual(client.get('/api/tasks/1').status_code, 200)
                    data = dict(name='Проверка API', subject='Python', date='2027-01-20', priority='plan', done=False)
                    response = client.post('/api/tasks', json=data)
                    self.assertEqual(response.status_code, 201)
                    task_id = response.json()['id']
                    self.assertEqual(client.get(f'/api/tasks/{task_id}').json()['name'], data['name'])
                    data['done'] = True
                    self.assertTrue(client.put(f'/api/tasks/{task_id}', json=data).json()['done'])
                    self.assertEqual(client.post('/api/tasks', json={}).status_code, 422)
                    self.assertEqual(client.get('/').status_code, 200)
                    self.assertEqual(client.get('/js/app.js').status_code, 200)
                    self.assertEqual(client.get('/docs').status_code, 200)
                    cors = client.options('/api/tasks', headers={'Origin':'http://localhost:5500','Access-Control-Request-Method':'POST'})
                    self.assertEqual(cors.status_code, 200)
                    self.assertEqual(cors.headers['access-control-allow-origin'], 'http://localhost:5500')
                with TestClient(app) as client:
                    self.assertTrue(client.get(f'/api/tasks/{task_id}').json()['done'])
                    self.assertEqual(client.delete(f'/api/tasks/{task_id}').status_code, 204)
                    self.assertEqual(client.get(f'/api/tasks/{task_id}').status_code, 404)
                    self.assertEqual(len(client.get('/api/tasks').json()), 8)
            finally:
                db.DB_PATH = old

if __name__ == '__main__':
    unittest.main()
