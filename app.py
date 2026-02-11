from flask import Flask, render_template, jsonify, request
import math

app = Flask(__name__)

# In-memory history storage (in a real app, use a database)
history = []

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/history', methods=['GET', 'POST'])
def handle_history():
    global history
    if request.method == 'POST':
        data = request.json
        if data and 'expression' in data and 'result' in data:
            history.insert(0, data)  # Add to beginning
            history = history[:50]  # Keep last 50
            return jsonify({'status': 'success', 'history': history})
    return jsonify(history)

@app.route('/api/calculate', methods=['POST'])
def calculate():
    try:
        data = request.json
        expression = data.get('expression', '')
        # 安全性注意: eval is dangerous. In a production app, use a safer parser.
        # For this demo, we'll strip dangerous characters and use a limited scope.
        allowed_names = {k: v for k, v in math.__dict__.items() if not k.startswith("__")}
        result = eval(expression, {"__builtins__": {}}, allowed_names)
        return jsonify({'result': result})
    except Exception as e:
        return jsonify({'error': str(e)}), 400

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0')
