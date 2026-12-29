jest.mock('../src/models',()=>({SecurityAlert:{findByPk:jest.fn()},InvestigationNote:{create:jest.fn(),findByPk:jest.fn()},SecurityEvent:{},User:{}}));
jest.mock('../src/services/socketService',()=>({emitToSoc:jest.fn()}));jest.mock('../src/services/auditService',()=>({logAudit:jest.fn()}));
const {SecurityAlert,InvestigationNote}=require('../src/models');const {emitToSoc}=require('../src/services/socketService');const {logAudit}=require('../src/services/auditService');
const {updateAlertStatus,addAlertNote}=require('../src/controllers/alertController');
describe('alert lifecycle',()=>{
let req,res,next;beforeEach(()=>{jest.clearAllMocks();req={params:{id:'alert-1'},body:{status:'Resolved'},user:{id:'analyst-1'}};res={status:jest.fn().mockReturnThis(),json:jest.fn()};next=jest.fn()});
test('resolving an alert timestamps, audits and broadcasts the update',async()=>{
const alert={id:'alert-1',alertCode:'CS-ALT-1',status:'Investigating',assignedTo:'analyst-1',update:jest.fn(async function(v){Object.assign(this,v)})};const refreshed={toJSON:()=>({id:'alert-1',status:'Resolved'})};SecurityAlert.findByPk.mockResolvedValueOnce(alert).mockResolvedValueOnce(refreshed);
await updateAlertStatus(req,res,next);expect(alert.update).toHaveBeenCalledWith(expect.objectContaining({status:'Resolved',resolvedAt:expect.any(Date)}));expect(logAudit).toHaveBeenCalledWith(expect.objectContaining({action:'ALERT_STATUS_UPDATED',resourceId:'alert-1'}));expect(emitToSoc).toHaveBeenCalledWith('alert:updated',{id:'alert-1',status:'Resolved'});
});
test('reopening clears resolved timestamp',async()=>{
const alert={id:'alert-1',status:'Resolved',update:jest.fn()};SecurityAlert.findByPk.mockResolvedValueOnce(alert).mockResolvedValueOnce({toJSON:()=>({})});req.body={status:'Investigating'};await updateAlertStatus(req,res,next);expect(alert.update).toHaveBeenCalledWith({status:'Investigating',resolvedAt:null});
});
test('trims notes and associates the authenticated analyst',async()=>{
SecurityAlert.findByPk.mockResolvedValue({id:'alert-1',alertCode:'CS-ALT-1'});InvestigationNote.create.mockResolvedValue({id:'note-1'});InvestigationNote.findByPk.mockResolvedValue({id:'note-1',content:'Evidence attached'});req.body={content:'  Evidence attached  ',noteType:'evidence'};
await addAlertNote(req,res,next);expect(InvestigationNote.create).toHaveBeenCalledWith(expect.objectContaining({alertId:'alert-1',authorId:'analyst-1',content:'Evidence attached',noteType:'evidence'}));expect(res.status).toHaveBeenCalledWith(201);
});
});