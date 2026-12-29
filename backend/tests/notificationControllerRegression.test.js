jest.mock('../src/models',()=>({Notification:{findAll:jest.fn(),findByPk:jest.fn(),update:jest.fn()}}));
jest.mock('../src/middleware/auth',()=>({isPrivileged:jest.fn(()=>false)}));
const {Op}=require('sequelize');
const {Notification}=require('../src/models');
const {isPrivileged}=require('../src/middleware/auth');
const {listNotifications,markRead,markAllRead}=require('../src/controllers/notificationController');
describe('notification controller regression coverage',()=>{
let req,res,next;
beforeEach(()=>{jest.clearAllMocks();req={user:{id:'u-1'},userRole:'registered_user',params:{id:'n-1'}};res={json:jest.fn()};next=jest.fn()});
test('lists only notifications targeted to the signed-in user or role',async()=>{
Notification.findAll.mockResolvedValue([{isRead:false},{isRead:true}]);
await listNotifications(req,res,next);
expect(Notification.findAll).toHaveBeenCalledWith(expect.objectContaining({limit:30,order:[['createdAt','DESC']],where:{[Op.or]:[{userId:'u-1'},{targetRole:'registered_user'}]}}));
expect(res.json).toHaveBeenCalledWith(expect.objectContaining({unreadCount:1}));
});
test('adds the security analyst stream for privileged accounts',async()=>{
isPrivileged.mockReturnValue(true);Notification.findAll.mockResolvedValue([]);
await listNotifications({...req,userRole:'super_admin'},res,next);
expect(Notification.findAll.mock.calls[0][0].where[Op.or]).toContainEqual({targetRole:'security_analyst'});
});
test('marks a notification as read and returns 404 for missing records',async()=>{
const item={update:jest.fn()};Notification.findByPk.mockResolvedValueOnce(item).mockResolvedValueOnce(null);
await markRead(req,res,next);expect(item.update).toHaveBeenCalledWith({isRead:true});
await markRead(req,res,next);expect(next).toHaveBeenCalledWith(expect.objectContaining({statusCode:404,code:'NOT_FOUND'}));
});
test('marks unread notifications only within the current user and role scope',async()=>{
Notification.update.mockResolvedValue([2]);await markAllRead(req,res,next);
const [values,options]=Notification.update.mock.calls[0];expect(values).toEqual({isRead:true});expect(options.where.isRead).toBe(false);
expect(options.where[Op.or]).toEqual([{userId:'u-1'},{targetRole:'registered_user'}]);
});
});