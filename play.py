import http.server
import socketserver
import webbrowser

PORT = 8000
webbrowser.open(f"http://localhost:{PORT}")

with socketserver.TCPServer(("", PORT), http.server.SimpleHTTPRequestHandler) as httpd:
    print(f"Game running at http://localhost:{PORT} - press the red Stop button in Thonny to close.")
    httpd.serve_forever()
