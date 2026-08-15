import express from 'express';
import cors from 'cors';
import { AccessToken } from 'livekit-server-sdk';

const app = express();
app.use(cors()); // allows your Boss/Worker web apps (on any domain) to call this server

const API_KEY = process.env.LIVEKIT_API_KEY;
const API_SECRET = process.env.LIVEKIT_API_SECRET;
const LIVEKIT_URL = process.env.LIVEKIT_URL;

if (!API_KEY || !API_SECRET || !LIVEKIT_URL) {
  console.warn('WARNING: LIVEKIT_API_KEY, LIVEKIT_API_SECRET, or LIVEKIT_URL is missing. Set them as environment variables before deploying.');
}

// Health check - visiting this URL in a browser should say the server is alive
app.get('/', (req, res) => {
  res.send('Crew Talk token server is running.');
});

// GET /token?room=peguis-public-works&identity=Danny-R&name=Danny%20R.
app.get('/token', async (req, res) => {
  try {
    const { room, identity, name } = req.query;
    if (!room || !identity) {
      return res.status(400).json({ error: 'room and identity query params are required' });
    }

    const at = new AccessToken(API_KEY, API_SECRET, {
      identity: String(identity),
      name: name ? String(name) : String(identity),
      ttl: '12h', // a full work shift
    });

    at.addGrant({
      roomJoin: true,
      room: String(room),
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    const token = await at.toJwt();
    res.json({ token, url: LIVEKIT_URL });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'failed to generate token' });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`Crew Talk token server listening on port ${port}`));
