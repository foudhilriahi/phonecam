# PhoneCam

 low-latency WebRTC camera system that turns old iPhones and Androids into PC webcams via a secure HTTPS signaling server.
The system uses a custom SSE-based protocol to bypass iOS Safari's restrictions on self-signed certificates and unencrypted media streams.
It features automatic QR-based pairing and a performance-tuned H.264 video pipeline for real-time streaming on local networks.

Upcoming Patches:
- Adaptive bitrate and resolution scaling based on WiFi signal strength.
- Multi-camera orchestration for switching between front and back sensors.
- Full camera sensor control including exposure, ISO, and focus from the PC dashboard.

Standalone Desktop App:
- An Electron-based desktop client is in development to allow PhoneCam to be used as a global virtual camera in apps like Zoom, OBS, and Discord.
