jest.mock('../src/models',()=>({UserSession:{findAndCountAll:jest.fn(),findByPk:jest.fn()},User:{}}));
jest.mock('../src/middleware/auth',()=>({isPrivileged:jest.fn(()=>false)}));
jest.mock('../src/services/auditService',()=>({logAudit:jest.fn()}));
const {UserSession}=require('../src/models');
const {isPrivileged}=require('../src/middleware/auth');
const {logAudit}=require('../src/services/auditService');
const {listSessions,revokeSession}=require('../src/controllers/sessionController');
describe('session controller regression coverage',()=>{
let req,res,next;
beforeEach(()=>{jest.clearAllMocks();req={query:{},params:{id:'s-1'},user:{id:'u-1'},userRole:'registered_user',session:{id:'s-1'}};res={json:jest.fn()};next=jest.fn()});
test('limits regular users to their own sessions and excludes token identifiers',async()=>{
UserSession.findAndCountAll.mockResolvedValue({rows:[{id:'s-1',toJSON:()=>({id:'s-1'})}],count:1});
await listSessions(req,res,next);
expect(UserSession.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({where:{userId:'u-1'},attributes:{exclude:['tokenJti']}}));
expect(res.json.mock.calls[0][0].data[0].isCurrent).toBe(true);
});
test('allows privileged roles to list sessions across users',async()=>{
isPrivileged.mockReturnValue(true);UserSession.findAndCountAll.mockResolvedValue({rows:[],count:0});
await listSessions({...req,userRole:'super_admin'},res,next);expect(UserSession.findAndCountAll.mock.calls[0][0].where).toEqual({});
});
test('blocks revocation of another users session',async()=>{
UserSession.findByPk.mockResolvedValue({id:'s-1',userId:'u-2',update:jest.fn()});
await revokeSession(req,res,next);expect(next).toHaveBeenCalledWith(expect.objectContaining({statusCode:403,code:'FORBIDDEN'}));expect(logAudit).not.toHaveBeenCalled();
});
test('revokes an owned session and writes an audit event',async()=>{
const session={id:'s-1',userId:'u-1',update:jest.fn()};UserSession.findByPk.mockResolvedValue(session);
await revokeSession(req,res,next);
expect(session.update).toHaveBeenCalledWith(expect.objectContaining({isActive:false,revokedAt:expect.any(Date)}));
expect(logAudit).toHaveBeenCalledWith(expect.objectContaining({action:'SESSION_REVOKED',resourceId:'s-1'}));
expect(res.json).toHaveBeenCalledWith({message:'Session revoked successfully.',id:'s-1'});
});
});