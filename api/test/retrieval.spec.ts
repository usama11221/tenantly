import { bestSentences, rank, tokenize } from '../src/ai/retrieval';

const docs = [
  { id: '1', title: 'Refund policy', body: 'Customers can request a full refund within 30 days. After that we offer credit.' },
  { id: '2', title: 'Support SLAs', body: 'Priority 1 incidents get a response within 30 minutes.' },
  { id: '3', title: 'Hiring process', body: 'Four stages: recruiter call, take-home, technical and values interviews.' },
];

describe('retrieval', () => {
  it('drops stop words and normalises', () => {
    expect(tokenize('What is the Refund policy?')).toEqual(['refund', 'policy']);
  });
  it('ranks the most relevant document first', () => {
    expect(rank('how do refunds work', docs)[0].doc.id).toBe('1');
    expect(rank('response time for priority incidents', docs)[0].doc.id).toBe('2');
  });
  it('returns nothing for unrelated questions', () => {
    expect(rank('quantum chromodynamics', docs)).toEqual([]);
  });
  it('extracts the matching sentence', () => {
    expect(bestSentences('refund days', docs[0].body)[0]).toContain('30 days');
  });
});
