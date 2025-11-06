/**
 * @file agentController.test.js
 * @description Unit and integration tests for agentController.js
 */

const { handleChat } = require('../controllers/agentController');
const { executeAgent } = require('../services/agentExecutor');

// Mock the external dependency
jest.mock('../services/agentExecutor', () => ({
  executeAgent: jest.fn(),
}));

// Mock response object for Express
const mockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('agentController.handleChat', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 400 if query is missing', async () => {
    const req = {
      body: {},
      headers: { 'x-user-info': JSON.stringify({ id: 'user1' }) },
    };
    const res = mockResponse();

    await handleChat(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Query is required.' });
  });

  it('should return 401 if user context header is missing', async () => {
    const req = { body: { query: 'Hello' }, headers: {} };
    const res = mockResponse();

    await handleChat(req, res);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'User context is required.' });
  });

  it('should return 400 for invalid user info header', async () => {
    const req = {
      body: { query: 'Hello' },
      headers: { 'x-user-info': 'not-json' },
    };
    const res = mockResponse();

    await handleChat(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid user context header.' });
  });

  it('should return 200 and call executeAgent with correct arguments', async () => {
    const req = {
      body: { query: 'Hello', conversationId: 'conv1' },
      headers: { 'x-user-info': JSON.stringify({ id: 'user1', name: 'Shashwat' }) },
    };
    const res = mockResponse();

    executeAgent.mockResolvedValue({
      response: { text: 'Hi there!' },
      history: [{ role: 'user', content: 'Hello' }],
    });

    await handleChat(req, res);

    expect(executeAgent).toHaveBeenCalledWith([], 'Hello', { id: 'user1', name: 'Shashwat' });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      response: 'Hi there!',
      conversationId: 'conv1',
    });
  });

  it('should handle internal server errors gracefully', async () => {
    const req = {
      body: { query: 'Hello' },
      headers: { 'x-user-info': JSON.stringify({ id: 'user1' }) },
    };
    const res = mockResponse();

    executeAgent.mockRejectedValue(new Error('Something went wrong'));

    await handleChat(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: 'An internal error occurred while processing your request.',
    });
  });

  it('should generate a new conversationId if not provided', async () => {
    const req = {
      body: { query: 'New chat' },
      headers: { 'x-user-info': JSON.stringify({ id: 'user2' }) },
    };
    const res = mockResponse();

    executeAgent.mockResolvedValue({
      response: { text: 'New conversation started' },
      history: [{ role: 'user', content: 'New chat' }],
    });

    await handleChat(req, res);
    const responseArg = res.json.mock.calls[0][0];

    expect(responseArg.response).toBe('New conversation started');
    expect(responseArg.conversationId).toBeDefined();
  });
});
