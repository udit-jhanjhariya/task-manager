from flask import Blueprint, request, jsonify, render_template, redirect, url_for, flash
from flask_login import login_user, logout_user, login_required, current_user
from . import db, bcrypt
from .models import User

auth_bp = Blueprint('auth', __name__, url_prefix='/auth')


@auth_bp.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('tasks.dashboard'))

    if request.method == 'POST':
        data = request.get_json() if request.is_json else request.form
        username = data.get('username', '').strip()
        email = data.get('email', '').strip()
        password = data.get('password', '')

        if not username or not email or not password:
            msg = 'All fields are required.'
            if request.is_json:
                return jsonify({'error': msg}), 400
            flash(msg, 'danger')
            return render_template('register.html')

        if User.query.filter_by(username=username).first():
            msg = 'Username already taken.'
            if request.is_json:
                return jsonify({'error': msg}), 409
            flash(msg, 'danger')
            return render_template('register.html')

        if User.query.filter_by(email=email).first():
            msg = 'Email already registered.'
            if request.is_json:
                return jsonify({'error': msg}), 409
            flash(msg, 'danger')
            return render_template('register.html')

        password_hash = bcrypt.generate_password_hash(password).decode('utf-8')
        user = User(username=username, email=email, password_hash=password_hash)
        db.session.add(user)
        db.session.commit()

        if request.is_json:
            return jsonify({'message': 'Registered successfully.'}), 201
        flash('Account created! Please log in.', 'success')
        return redirect(url_for('auth.login'))

    return render_template('register.html')


@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('tasks.dashboard'))

    if request.method == 'POST':
        data = request.get_json() if request.is_json else request.form
        username = data.get('username', '').strip()
        password = data.get('password', '')

        user = User.query.filter_by(username=username).first()
        if user and bcrypt.check_password_hash(user.password_hash, password):
            login_user(user, remember=True)
            if request.is_json:
                return jsonify({'message': 'Logged in successfully.'}), 200
            return redirect(url_for('tasks.dashboard'))

        msg = 'Invalid username or password.'
        if request.is_json:
            return jsonify({'error': msg}), 401
        flash(msg, 'danger')

    return render_template('login.html')


@auth_bp.route('/logout')
@login_required
def logout():
    logout_user()
    flash('You have been logged out.', 'info')
    return redirect(url_for('auth.login'))
