const { rank, spearman, summary } = require('./stats');

test('the same order gives 1, the reverse order gives -1', () => {
  expect(spearman([1, 2, 3, 4], [10, 20, 30, 40])).toBeCloseTo(1);
  expect(spearman([1, 2, 3, 4], [4, 3, 2, 1])).toBeCloseTo(-1);
});

test('ties share the average rank', () => {
  expect(rank([5, 5, 1])).toEqual([2.5, 2.5, 1]);
});

test('a constant list has no correlation', () => {
  expect(spearman([1, 1, 1], [1, 2, 3])).toBeNull();
});

test('summary of 1 to 5', () => {
  const s = summary([1, 2, 3, 4, 5]);
  expect(s.mean).toBe(3);
  expect(s.median).toBe(3);
  expect(s.p95).toBe(5);
});
