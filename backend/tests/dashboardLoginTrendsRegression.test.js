jest.mock('../src/models',()=>({User:{},LoginAttempt:{findAll:jest.fn()},SecurityEvent:{findAll:jest.fn()},SecurityAlert:{},UserSession:{},AnomalyPrediction:{findAll:jest.fn()}}));
jest.mock('../src/services/aiClient',()=>({}));
const {LoginAttempt,SecurityEvent,AnomalyPrediction}=require('../src/models');
const {getLoginTrends}=require('../src/controllers/dashboardController');
describe('dashboard login trends',()=>{
afterEach(()=>jest.useRealTimers());
beforeEach(()=>{jest.clearAllMocks();LoginAttempt.findAll.mockResolvedValue([]);SecurityEvent.findAll.mockResolvedValue([]);AnomalyPrediction.findAll.mockResolvedValue([])});
test('clamps short windows to seven days and zero-fills buckets',async()=>{
jest.useFakeTimers().setSystemTime(new Date('2026-12-29T12:00:00Z'));
const res={json:jest.fn()},next=jest.fn();await getLoginTrends({query:{days:'2'}},res,next);
expect(res.json.mock.calls[0][0].days).toBe(7);expect(res.json.mock.calls[0][0].series).toHaveLength(7);expect(next).not.toHaveBeenCalled();
});
test('aggregates statuses, incidents, anomalies and average risk',async()=>{
jest.useFakeTimers().setSystemTime(new Date('2026-12-29T12:00:00Z'));
LoginAttempt.findAll.mockResolvedValue([{status:'success',riskScore:20,createdAt:new Date('2026-12-29T08:00:00Z')},{status:'failed',riskScore:41,createdAt:new Date('2026-12-29T09:00:00Z')},{status:'suspicious',riskScore:60,createdAt:new Date('2026-12-29T10:00:00Z')}]);
SecurityEvent.findAll.mockResolvedValue([{createdAt:new Date('2026-12-29T10:00:00Z')}]);AnomalyPrediction.findAll.mockResolvedValue([{isAnomaly:true,createdAt:new Date('2026-12-29T10:00:00Z')}]);
const res={json:jest.fn()};await getLoginTrends({query:{days:'14'}},res,jest.fn());
expect(res.json.mock.calls[0][0].series[13]).toMatchObject({total:3,success:1,failed:1,suspicious:1,incidents:1,anomalies:1,avgRisk:40});
});
});