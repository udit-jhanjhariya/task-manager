from flask import Blueprint, request, jsonify, render_template
from flask_login import login_required, current_user
from . import db, socketio
from .models import Task

tasks_bp = Blueprint('tasks', __name__)


@tasks_bp.route('/')
@login_required
def dashboard():
    return render_template('dashboard.html', username=current_user.username)


# ── GET all tasks ──────────────────────────────────────────────────────────────
@tasks_bp.route('/api/tasks', methods=['GET'])
@login_required
def get_tasks():
    tasks = (Task.query
             .filter_by(user_id=current_user.id)
             .order_by(Task.created_at.desc())
             .all())
    return jsonify([t.to_dict() for t in tasks])


# ── CREATE task ────────────────────────────────────────────────────────────────
@tasks_bp.route('/api/tasks', methods=['POST'])
@login_required
def create_task():
    data = request.get_json()
    if not data or not data.get('title', '').strip():
        return jsonify({'error': 'Title is required.'}), 400

    task = Task(
        title=data['title'].strip(),
        description=data.get('description', '').strip(),
        priority=data.get('priority', 'Medium'),
        status=data.get('status', 'Pending'),
        user_id=current_user.id,
    )
    db.session.add(task)
    db.session.commit()

    socketio.emit('task_update', {'action': 'created', 'task': task.to_dict()})
    return jsonify(task.to_dict()), 201


# ── UPDATE task ────────────────────────────────────────────────────────────────
@tasks_bp.route('/api/tasks/<int:task_id>', methods=['PUT'])
@login_required
def update_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=current_user.id).first_or_404()
    data = request.get_json()

    if 'title' in data:
        task.title = data['title'].strip()
    if 'description' in data:
        task.description = data['description'].strip()
    if 'priority' in data:
        task.priority = data['priority']
    if 'status' in data:
        task.status = data['status']

    db.session.commit()
    socketio.emit('task_update', {'action': 'updated', 'task': task.to_dict()})
    return jsonify(task.to_dict())


# ── DELETE task ────────────────────────────────────────────────────────────────
@tasks_bp.route('/api/tasks/<int:task_id>', methods=['DELETE'])
@login_required
def delete_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=current_user.id).first_or_404()
    db.session.delete(task)
    db.session.commit()

    socketio.emit('task_update', {'action': 'deleted', 'task_id': task_id})
    return jsonify({'message': 'Task deleted.'})
