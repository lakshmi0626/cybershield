jest.mock('uuid',()=>({v4:()=> 'prediction-1'}));
jest.mock('../src/models',()=>({AnomalyPrediction:{create:jest.fn(),findAndCountAll:jest.fn()},User:{}}));
jest.mock('../src/services/aiClient',()=>({detectAnomaly:jest.fn(),getModelStatus:jest.fn()}));
jest.mock('../src/services/auditService',()=>({logAudit:jest.fn()}));
const {AnomalyPrediction}=require('../src/models');
const aiClient=require('../src/services/aiClient');
const {logAudit}=require('../src/services/auditService');
const {detectAnomaly,listPredictions,getModelStatus}=require('../src/controllers/aiController');
describe('AI controller prediction workflows',()=>{
let req,res,next;
beforeEach(()=>{jest.clearAllMocks();req={body:{},query:{},user:{id:'u-1'},userRole:'security_analyst'};res={json:jest.fn()};next=jest.fn()});
test('persists model prediction and records an audit event',async()=>{
aiClient.detectAnomaly.mockResolvedValue({model_name:'test-model',is_anomaly:true,anomaly_score:-0.4,normalized_risk_score:88,risk_classification:'high',explanations:[],data_disclaimer:'advisory'});
AnomalyPrediction.create.mockResolvedValue({id:'prediction-1',isAnomaly:true});
await detectAnomaly(req,res,next);
expect(AnomalyPrediction.create).toHaveBeenCalledWith(expect.objectContaining({userId:'u-1',modelName:'test-model',isAnomaly:true,normalizedRiskScore:88,isSimulated:false}));
expect(logAudit).toHaveBeenCalledWith(expect.objectContaining({action:'AI_ANOMALY_CHECK',resourceId:'prediction-1'}));
expect(res.json).toHaveBeenCalledWith(expect.objectContaining({prediction:{id:'prediction-1',isAnomaly:true}}));
});
test('applies validated anomaly and risk filters to prediction listing',async()=>{
AnomalyPrediction.findAndCountAll.mockResolvedValue({rows:[],count:0});req.query={isAnomaly:'true',riskClassification:'high',page:'2',limit:'5'};
await listPredictions(req,res,next);
expect(AnomalyPrediction.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({where:{isAnomaly:true,riskClassification:'high'},limit:5,offset:5,order:[['createdAt','DESC']]}));
});
test('ignores unsupported risk classifications',async()=>{
AnomalyPrediction.findAndCountAll.mockResolvedValue({rows:[],count:0});req.query.riskClassification='urgent';
await listPredictions(req,res,next);expect(AnomalyPrediction.findAndCountAll.mock.calls[0][0].where).toEqual({});
});
test('returns AI model status from the service client',async()=>{
aiClient.getModelStatus.mockResolvedValue({reachable:true,model_ready:true});await getModelStatus(req,res,next);
expect(res.json).toHaveBeenCalledWith({reachable:true,model_ready:true});
});
});