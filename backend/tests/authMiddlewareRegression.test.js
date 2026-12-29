jest.mock('jsonwebtoken',()=>({verify:jest.fn()}));
jest.mock('../src/config/env',()=>({jwt:{secret:'test-secret'}}));
jest.mock('../src/models',()=>({User:{findByPk:jest.fn()},Role:{},UserSession:{findOne:jest.fn()}}));
const jwt=require('jsonwebtoken');
const {User,UserSession}=require('../src/models');
const {authenticate,authorize,isPrivileged}=require('../src/middleware/auth');
describe('authentication middleware boundaries',()=>{
let req,next;
beforeEach(()=>{jest.clearAllMocks();req={headers:{authorization:'Bearer test-token'}};next=jest.fn()});
test('rejects requests without bearer credentials',async()=>{
await authenticate({...req,headers:{}},{},next);expect(next).toHaveBeenCalledWith(expect.objectContaining({statusCode:401,code:'AUTH_REQUIRED'}));
});
test('rejects invalid JWT before checking database sessions',async()=>{
jwt.verify.mockImplementation(()=>{throw new Error('bad token')});
await authenticate(req,{},next);expect(next).toHaveBeenCalledWith(expect.objectContaining({statusCode:401,code:'INVALID_TOKEN'}));
expect(UserSession.findOne).not.toHaveBeenCalled();
});
test('rejects revoked or missing sessions',async()=>{
jwt.verify.mockReturnValue({sub:'u-1',jti:'j-1'});UserSession.findOne.mockResolvedValue(null);
await authenticate(req,{},next);expect(next).toHaveBeenCalledWith(expect.objectContaining({statusCode:401,code:'SESSION_REVOKED'}));
expect(User.findByPk).not.toHaveBeenCalled();
});
test('enforces role allowlists and identifies privileged roles',()=>{
const denied=jest.fn();authorize('super_admin')({user:{id:'u-1'},userRole:'registered_user'},{},denied);
expect(denied).toHaveBeenCalledWith(expect.objectContaining({statusCode:403,code:'FORBIDDEN'}));
expect(isPrivileged('super_admin')).toBe(true);expect(isPrivileged('security_analyst')).toBe(true);expect(isPrivileged('registered_user')).toBe(false);
});
});