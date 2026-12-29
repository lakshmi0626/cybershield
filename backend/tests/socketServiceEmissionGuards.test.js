jest.mock('socket.io', () => ({ Server: jest.fn() }));
jest.mock('jsonwebtoken', () => ({ verify: jest.fn() }));
jest.mock('../src/config/env', () => ({ corsOrigin: 'http://localhost:5173', jwt: { secret: 'test' } }));
jest.mock('../src/models', () => ({ User: {}, Role: {}, UserSession: {} }));
const sockets = require('../src/services/socketService');
describe('socket service emission guards', () => {
  test('SOC emitter is safe before initialization', () => {
    expect(() => sockets.emitToSoc('security_event:new', { id: 'e1' })).not.toThrow();
  });
  test('user emitter ignores missing recipient and is safe before initialization', () => {
    expect(() => sockets.emitToUser(null, 'notification:new', {})).not.toThrow();
  });
  test('role emitter ignores missing role and is safe before initialization', () => {
    expect(() => sockets.emitToRole('', 'notification:new', {})).not.toThrow();
  });
  test('reports no active socket server before initialization', () => {
    expect(sockets.getIo()).toBeNull();
  });
});
