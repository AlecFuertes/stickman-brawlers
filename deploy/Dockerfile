FROM nginx:alpine

# Remove default nginx config and static files
RUN rm -rf /etc/nginx/conf.d/default.conf /usr/share/nginx/html/*

# Copy Cloud Run nginx config (listens on port 8080)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy game files
COPY index.html manifest.json sr-logo-s.png sr-logo-r.png /usr/share/nginx/html/
COPY models /usr/share/nginx/html/models
COPY sprites /usr/share/nginx/html/sprites

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
