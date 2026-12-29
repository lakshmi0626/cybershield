jest.mock('../src/models',()=>({LoginAttempt:{findAll:jest.fn(),count:jest.fn()},SecurityAlert:{findAll:jest.fn(),count:jest.fn()},AnomalyPrediction:{findAll:jest.fn(),count:jest.fn()},User:{count:jest.fn()}}));
jest.mock('../src/services/reportService',()=>({toCsv:jest.fn(()=> 'username,status\nanalyst,failed'),buildPdfBuffer:jest.fn(async()=>Buffer.from('pdf'))}));
jest.mock('../src/services/auditService',()=>({logAudit:jest.fn()}));
const {Op}=require('sequelize');
const {LoginAttempt,SecurityAlert}=require('../src/models');
const {toCsv,buildPdfBuffer}=require('../src/services/reportService');
const {logAudit}=require('../src/services/auditService');
const {exportReport}=require('../src/controllers/reportController');
describe('report export controller regression coverage',()=>{
let req,res,next;
beforeEach(()=>{jest.clearAllMocks();req={params:{type:'failed-logins'},query:{format:'csv'},user:{username:'analyst'}};res={setHeader:jest.fn(),send:jest.fn()};next=jest.fn();LoginAttempt.findAll.mockResolvedValue([{username:'analyst',status:'failed',riskScore:90}])});
test('exports only failed and locked login records as CSV',async()=>{
await exportReport(req,res,next);
expect(LoginAttempt.findAll).toHaveBeenCalledWith(expect.objectContaining({where:{status:{[Op.in]:['failed','locked']}},limit:500}));
expect(toCsv).toHaveBeenCalled();expect(res.setHeader).toHaveBeenCalledWith('Content-Type','text/csv; charset=utf-8');
expect(res.send).toHaveBeenCalledWith('username,status\nanalyst,failed');
expect(logAudit).toHaveBeenCalledWith(expect.objectContaining({action:'REPORT_EXPORTED',resourceId:'failed-logins'}));
});
test('generates PDF response for supported report type',async()=>{
req.params.type='security-incidents';req.query.format='pdf';SecurityAlert.findAll.mockResolvedValue([{status:'New',severity:'critical'}]);
await exportReport(req,res,next);expect(buildPdfBuffer).toHaveBeenCalledWith(expect.objectContaining({title:'Security Incidents & Alerts Report'}));
expect(res.setHeader).toHaveBeenCalledWith('Content-Type','application/pdf');expect(res.send).toHaveBeenCalledWith(Buffer.from('pdf'));
});
test('rejects unknown report types before querying data',async()=>{
req.params.type='not-a-report';await exportReport(req,res,next);
expect(next).toHaveBeenCalledWith(expect.objectContaining({statusCode:400,code:'INVALID_REPORT_TYPE'}));expect(LoginAttempt.findAll).not.toHaveBeenCalled();
});
test('forwards report query failures to error middleware',async()=>{
LoginAttempt.findAll.mockRejectedValueOnce(new Error('database unavailable'));await exportReport(req,res,next);
expect(next).toHaveBeenCalledWith(expect.objectContaining({message:'database unavailable'}));
});
});