const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User, Role, UserSession } = require('../models');

let io = null;

const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigin.split(',').map((s) => s.trim()),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Authorize every Socket.IO connection via JWT + active session check
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();

      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, env.jwt.secret);
      const session = await UserSession.findOne({
        where: { tokenJti: decoded.jti, userId: decoded.sub, isActive: true },
      });
      if (!session) return next(new Error('Session inactive'));

      const user = await User.findByPk(decoded.sub, {
        include: [{ model: Role, as: 'role', attributes: ['name'] }],
      });
      if (!user || user.status === 'suspended') return next(new Error('User unauthorized'));

      socket.user = {
        id: user.id,
        username: user.username,
        role: user.role ? user.role.name : 'registered_user',
      };
      return next();
    } catch (_err) {
      return next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);
    socket.join(`role:${role}`);

    if (role === 'super_admin' || role === 'security_analyst') {
      socket.join('soc_monitoring');
    }

    socket.emit('connected', { status: 'ok', role });
  });

  return io;
};

const emitToSoc = (event, payload) => {
  if (!io) return;
  io.to('soc_monitoring').emit(event, payload);
};

const emitToUser = (userId, event, payload) => {
  if (!io || !userId) return;
  io.to(`user:${userId}`).emit(event, payload);
};

const emitToRole = (role, event, payload) => {
  if (!io || !role) return;
  io.to(`role:${role}`).emit(event, payload);
};

const getIo = () => io;

module.exports = { initSocket, emitToSoc, emitToUser, emitToRole, getIo };
