const { classifyRiskLevel } = require('../src/services/detectionEngine');

describe('Login risk level classification', () => {
  test.each([
    [0, 'low'], [29, 'low'], [30, 'medium'], [49, 'medium'],
    [69, 'medium'], [70, 'high'], [100, 'high'],
  ])('maps risk score %i to %s', (score, expected) => {
    expect(classifyRiskLevel(score)).toBe(expected);
  });

  test('keeps the threshold transitions monotonic', () => {
    const scores = [0, 29, 30, 69, 70, 100];
    const levels = scores.map(classifyRiskLevel);
    expect(levels).toEqual(['low', 'low', 'medium', 'medium', 'high', 'high']);
  });
});
