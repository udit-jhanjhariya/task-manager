import pandas as pd
import numpy as np
from flask import Blueprint, jsonify
from flask_login import login_required, current_user
from .models import Task

analytics_bp = Blueprint('analytics', __name__)


@analytics_bp.route('/api/analytics')
@login_required
def get_analytics():
    tasks = Task.query.filter_by(user_id=current_user.id).all()

    if not tasks:
        return jsonify({
            'total': 0,
            'completed': 0,
            'pending': 0,
            'in_progress': 0,
            'completion_percentage': 0.0,
            'priority_distribution': {'High': 0, 'Medium': 0, 'Low': 0},
            'daily_trend': [],
        })

    # Build DataFrame from task dicts
    df = pd.DataFrame([t.to_dict() for t in tasks])
    df['created_at'] = pd.to_datetime(df['created_at'])

    total = len(df)
    completed = int((df['status'] == 'Completed').sum())
    pending = int((df['status'] == 'Pending').sum())
    in_progress = int((df['status'] == 'In Progress').sum())
    completion_pct = float(np.round((completed / total) * 100, 2))

    # Priority distribution — fill missing priorities with 0
    raw_dist = df['priority'].value_counts().to_dict()
    priority_distribution = {
        'High': raw_dist.get('High', 0),
        'Medium': raw_dist.get('Medium', 0),
        'Low': raw_dist.get('Low', 0),
    }

    # Daily creation trend
    daily_trend = (
        df.groupby(df['created_at'].dt.date)
        .size()
        .reset_index(name='count')
        .rename(columns={'created_at': 'date'})
        .assign(date=lambda x: x['date'].astype(str))
        .to_dict(orient='records')
    )

    return jsonify({
        'total': total,
        'completed': completed,
        'pending': pending,
        'in_progress': in_progress,
        'completion_percentage': completion_pct,
        'priority_distribution': priority_distribution,
        'daily_trend': daily_trend,
    })
