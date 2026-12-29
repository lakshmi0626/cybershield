jest.mock('../src/models',()=>({SecurityEvent:{findAndCountAll:jest.fn()},User:{}}));
const {SecurityEvent}=require('../src/models');
const {listSecurityEvents}=require('../src/controllers/securityEventController');
describe('Security event listing controller',()=>{
let req,res,next;
beforeEach(()=>{jest.clearAllMocks();req={query:{}};res={json:jest.fn()};next=jest.fn();SecurityEvent.findAndCountAll.mockResolvedValue({rows:[{id:'e1'}],count:1})});
test('returns paginated event results with default page size',async()=>{await listSecurityEvents(req,res,next);expect(SecurityEvent.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({limit:20,offset:0,order:[['createdAt','DESC']]}));expect(res.json).toHaveBeenCalledWith(expect.objectContaining({data:[{id:'e1'}]}));expect(next).not.toHaveBeenCalled()});
test('applies severity, category, and trimmed search filters',async()=>{req.query={severity:'high',category:'High-risk login',search:'  login  ',page:'2',limit:'5'};await listSecurityEvents(req,res,next);const arg=SecurityEvent.findAndCountAll.mock.calls[0][0];expect(arg.where.severity).toBe('high');expect(arg.where.category).toBe('High-risk login');expect(arg.where[require('sequelize').Op.or]).toHaveLength(4);expect(arg.limit).toBe(5);expect(arg.offset).toBe(5)});
test('ignores unsupported severity filters rather than querying arbitrary values',async()=>{req.query.severity='urgent';await listSecurityEvents(req,res,next);expect(SecurityEvent.findAndCountAll.mock.calls[0][0].where.severity).toBeUndefined()});
test('forwards database errors to the error middleware',async()=>{SecurityEvent.findAndCountAll.mockRejectedValueOnce(new Error('db unavailable'));await listSecurityEvents(req,res,next);expect(next).toHaveBeenCalledWith(expect.objectContaining({message:'db unavailable'}))});
});
