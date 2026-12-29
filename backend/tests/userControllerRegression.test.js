jest.mock('../src/models',()=>({User:{findAndCountAll:jest.fn(),findByPk:jest.fn()},Role:{},UserSession:{findAll:jest.fn(),update:jest.fn()},LoginAttempt:{findAll:jest.fn()}}));
jest.mock('../src/services/auditService',()=>({logAudit:jest.fn()}));
const {Op}=require('sequelize');
const {User,UserSession,LoginAttempt}=require('../src/models');
const {logAudit}=require('../src/services/auditService');
const {getUserById,updateUser,deleteUser}=require('../src/controllers/userController');
describe('user controller access and update rules',()=>{
let req,res,next;
beforeEach(()=>{jest.clearAllMocks();req={params:{id:'u-2'},query:{},body:{},user:{id:'u-1'},userRole:'registered_user'};res={json:jest.fn()};next=jest.fn()});
test('blocks a regular user from reading another profile',async()=>{
await getUserById(req,res,next);expect(next).toHaveBeenCalledWith(expect.objectContaining({statusCode:403,code:'FORBIDDEN'}));expect(User.findByPk).not.toHaveBeenCalled();
});
test('allows a user to read own profile and returns token-free sessions',async()=>{
User.findByPk.mockResolvedValue({id:'u-1'});UserSession.findAll.mockResolvedValue([{id:'s-1'}]);LoginAttempt.findAll.mockResolvedValue([{id:'l-1'}]);
await getUserById({...req,params:{id:'u-1'}},res,next);
expect(UserSession.findAll).toHaveBeenCalledWith(expect.objectContaining({attributes:{exclude:['tokenJti']},limit:10}));
expect(res.json).toHaveBeenCalledWith({user:{id:'u-1'},sessions:[{id:'s-1'}],recentLogins:[{id:'l-1'}]});
});
test('rejects self-deletion before loading the user record',async()=>{
await deleteUser({...req,params:{id:'u-1'}},res,next);
expect(next).toHaveBeenCalledWith(expect.objectContaining({statusCode:400,code:'SELF_DELETE_BLOCKED'}));expect(User.findByPk).not.toHaveBeenCalled();
});
test('records successful profile updates in the audit trail',async()=>{
const user={id:'u-2',update:jest.fn(),role:{id:'r-1',name:'registered_user'}};
User.findByPk.mockResolvedValueOnce(user).mockResolvedValueOnce({id:'u-2',fullName:'Updated Name'});
await updateUser({...req,body:{fullName:' Updated Name '}},res,next);
expect(user.update).toHaveBeenCalledWith({fullName:'Updated Name'});
expect(logAudit).toHaveBeenCalledWith(expect.objectContaining({action:'USER_UPDATED',resourceId:'u-2'}));
expect(res.json).toHaveBeenCalledWith({id:'u-2',fullName:'Updated Name'});
});
});