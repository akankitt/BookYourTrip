// Mock the dependencies
const mockRunConversation = jest.fn();
const mockFindTool = jest.fn();
const mockToolExecute = jest.fn();

// Mock the modules
jest.mock('./gemini', () => ({
    runConversation: mockRunConversation,
}));

jest.mock('./tools', () => ({
    findTool: mockFindTool,
}));

// We need to re-import the module *after* the mocks are set up
const { executeAgent } = require('./agentExecutor');

describe('executeAgent Service', () => {

    const mockUserInfo = { id: 'user-123' };
    let initialHistory;

    beforeEach(() => {
        // Reset all mock implementations and call history
        mockRunConversation.mockReset();
        mockFindTool.mockReset();
        mockToolExecute.mockReset();
        
        // Set a default initial history for tests
        initialHistory = [{ role: 'user', parts: [{ text: 'Hello' }] }];
    });

    // --- Test 1: Simple Text Response ---
    it('should return a simple text response from the model', async () => {
        // Arrange: Mock the model to return a text response immediately
        mockRunConversation.mockResolvedValue({
            candidates: [{
                content: {
                    role: 'model',
                    parts: [{ text: 'Hi, how can I help?' }]
                }
            }],
            text: () => 'Hi, how can I help?' // Helper function for text
        });

        // Act
        const { response, history } = await executeAgent(initialHistory, 'Hello', mockUserInfo);

        // Assert
        expect(response.text).toBe('Hi, how can I help?');
        expect(mockRunConversation).toHaveBeenCalledTimes(1);
        expect(mockFindTool).not.toHaveBeenCalled();
        // History should contain initial + new user query (from implementation) + model response
        // Note: The implementation adds the new user query *inside* executeAgent
        expect(history).toHaveLength(3); 
        expect(history[2].parts[0].text).toBe('Hi, how can I help?');
    });

    // --- Test 2: Successful Tool Call ---
    it('should call a tool, get a result, and return a final response', async () => {
        // Arrange
        // Step 1: Model asks to call a tool
        mockRunConversation.mockResolvedValueOnce({
            candidates: [{
                content: {
                    role: 'model',
                    parts: [{ functionCall: { name: 'searchTool', args: { query: 'test' } } }]
                }
            }]
        });

        // Step 2: Model gives a final text response
        mockRunConversation.mockResolvedValueOnce({
            candidates: [{
                content: {
                    role: 'model',
                    parts: [{ text: 'The search result is 42.' }]
                }
            }],
            text: () => 'The search result is 42.'
        });

        // Mock the tool finding and execution
        mockToolExecute.mockResolvedValue('Tool result: 42');
        mockFindTool.mockReturnValue({
            name: 'searchTool',
            execute: mockToolExecute,
        });

        // Act
        const { response, history } = await executeAgent([], 'Search for test', mockUserInfo);

        // Assert
        expect(mockRunConversation).toHaveBeenCalledTimes(2);
        expect(mockFindTool).toHaveBeenCalledWith('searchTool');
        
        // Verify the tool was called with the correct arguments
        expect(mockToolExecute).toHaveBeenCalledTimes(1);
        const toolCallArgs = mockToolExecute.mock.calls[0];
        expect(toolCallArgs[0]).toEqual({ query: 'test' }); // args
        expect(toolCallArgs[1]).toBe(mockUserInfo); // userInfo
        
        // Verify the history was passed (it's passed by reference, so it may have been modified)
        // At minimum, it should have the user query and model's tool call at the start
        const historyAtToolCall = toolCallArgs[2];
        expect(historyAtToolCall[0].role).toBe('user');
        expect(historyAtToolCall[0].parts[0].text).toBe('Search for test');
        expect(historyAtToolCall[1].role).toBe('model');
        expect(historyAtToolCall[1].parts[0].functionCall.name).toBe('searchTool');
        
        // Check final response
        expect(response.text).toBe('The search result is 42.');
        
        // Check final history (user query + model tool call + function response + final model text)
        expect(history).toHaveLength(4);
        expect(history[2].role).toBe('function');
        expect(history[2].parts[0].functionResponse.response.content).toBe('Tool result: 42');
        expect(history[3].parts[0].text).toBe('The search result is 42.');
    });

    // --- Test 3: Unknown Tool ---
    it('should return an error if the model tries to call an unknown tool', async () => {
        // Arrange
        mockRunConversation.mockResolvedValueOnce({
            candidates: [{
                content: {
                    role: 'model',
                    parts: [{ functionCall: { name: 'unknownTool', args: {} } }]
                }
            }]
        });

        // Mock findTool to return undefined
        mockFindTool.mockReturnValue(undefined);

        // Act
        const { response, history } = await executeAgent([], 'Use unknown tool', mockUserInfo);

        // Assert
        const expectedError = "Sorry, I tried to use an unknown tool named 'unknownTool'.";
        expect(response.text).toBe(expectedError);
        expect(mockRunConversation).toHaveBeenCalledTimes(1);
        expect(mockFindTool).toHaveBeenCalledWith('unknownTool');
        expect(mockToolExecute).not.toHaveBeenCalled();
        
        // History: user query + model tool call + model error response
        expect(history).toHaveLength(3);
        expect(history[2].parts[0].text).toBe(expectedError);
    });

    // --- Test 4: Max Turns Fallback ---
    it('should return a fallback message after hitting MAX_TURNS', async () => {
        // Arrange: Mock the model to *always* call a tool
        mockRunConversation.mockResolvedValue({
            candidates: [{
                content: {
                    role: 'model',
                    parts: [{ functionCall: { name: 'searchTool', args: { query: 'loop' } } }]
                }
            }]
        });

        // Mock the tool
        mockToolExecute.mockResolvedValue('Tool loop result');
        mockFindTool.mockReturnValue({
            name: 'searchTool',
            execute: mockToolExecute,
        });

        // Act
        const { response, history } = await executeAgent([], 'Loop me', mockUserInfo);

        // Assert
        const fallbackError = "Sorry, I seem to be stuck. Please try rephrasing.";
        expect(response.text).toBe(fallbackError);
        
        // MAX_TURNS is 10
        expect(mockRunConversation).toHaveBeenCalledTimes(10); 
        expect(mockToolExecute).toHaveBeenCalledTimes(10);
        
        // History: 1 user query + (10 model tool calls + 10 function responses) + 1 fallback error
        expect(history).toHaveLength(1 + 20 + 1); 
        expect(history[history.length - 1].parts[0].text).toBe(fallbackError);
    });

});
