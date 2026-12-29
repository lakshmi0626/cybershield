const authService = require('../services/authService');
const { User, Role, UserSession, LoginAttempt } = require('../models');

const register = async (req, res, next) => {
  try {
    const user = await authService.registerUser(req.body, req);
    res.status(201).json({ message: 'Registration successful. You can now sign in.', user });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const identifier = req.body.identifier || req.body.email || req.body.username;
    const result = await authService.loginUser(
      { identifier, password: req.body.password, locationOverride: req.body.location },
      req
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logoutUser(req);
    res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const result = await authService.initiatePasswordReset(req.body.email, req);
    res.json(result);
  } catch (err) {
    next(err);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const result = await authService.resetPassword(
      { token: req.body.token, newPassword: req.body.newPassword },
      req
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [{ model: Role, as: 'role', attributes: ['id', 'name', 'permissions'] }],
    });
    const activeSessions = await UserSession.count({
      where: { userId: req.user.id, isActive: true },
    });
    const recentLogins = await LoginAttempt.findAll({
      where: { userId: req.user.id },
      order: [['createdAt', 'DESC']],
      limit: 10,
    });
    res.json({
      user: { ...user.toJSON(), roleName: user.role ? user.role.name : 'registered_user' },
      activeSessions,
      recentLogins,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, logout, forgotPassword, resetPassword, me };
