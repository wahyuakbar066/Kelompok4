const chatService = require('../services/chatService');

/**
 * POST /api/chat
 * Body: { message: string, history?: [{ role: 'user'|'assistant', content: string }] }
 */
async function postChat(req, res, next) {
  try {
    const { message, history } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      const err = new Error('Pesan tidak boleh kosong.');
      err.status = 400;
      throw err;
    }
    if (message.length > 1000) {
      const err = new Error('Pesan terlalu panjang (maksimal 1000 karakter).');
      err.status = 400;
      throw err;
    }
    const result = await chatService.chat(
      message.trim(),
      Array.isArray(history) ? history : []
    );
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

module.exports = { postChat };
