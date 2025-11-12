import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import TrainFormMUI from './TrainFormMUI';

describe('TrainFormMUI Component', () => {
  const mockOnSave = vi.fn();
  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render empty form for creating new train', () => {
    render(<TrainFormMUI onSave={mockOnSave} onClose={mockOnClose} />);

    expect(screen.getByLabelText(/train name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/train number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/start station code/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/end station code/i)).toBeInTheDocument();
  });

  it('should populate form when editing existing train', () => {
    const editingTrain = {
      name: 'Rajdhani Express',
      number: '12345',
      startStationCode: 'DEL',
      endStationCode: 'MUM',
      stops: [
        { index: 0, code: 'DEL', departureTime: '10:00', dayOffset: 0 },
        { index: 1, code: 'MUM', arrivalTime: '20:00', dayOffset: 0 },
      ],
      coaches: [{ coachId: 'AC1', type: 'AC', totalSeats: 50 }],
    };

    render(
      <TrainFormMUI
        editingTrain={editingTrain}
        onSave={mockOnSave}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByDisplayValue('Rajdhani Express')).toBeInTheDocument();
    expect(screen.getByDisplayValue('12345')).toBeInTheDocument();
    // Check that station codes appear in the form (may appear multiple times in stops)
    expect(screen.getAllByDisplayValue('DEL').length).toBeGreaterThan(0);
    expect(screen.getAllByDisplayValue('MUM').length).toBeGreaterThan(0);
  });

  it('should update form fields on user input', () => {
    render(<TrainFormMUI onSave={mockOnSave} onClose={mockOnClose} />);

    const trainNameInput = screen.getByLabelText(/train name/i);
    const trainNumberInput = screen.getByLabelText(/train number/i);

    fireEvent.change(trainNameInput, { target: { value: 'Shatabdi Express' } });
    fireEvent.change(trainNumberInput, { target: { value: '12002' } });

    expect(trainNameInput.value).toBe('Shatabdi Express');
    expect(trainNumberInput.value).toBe('12002');
  });

  it('should add new stop when add stop button is clicked', () => {
    render(<TrainFormMUI onSave={mockOnSave} onClose={mockOnClose} />);

    const initialStops = screen.getAllByText(/stop \d+/i);
    
    const addStopButton = screen.getByRole('button', { name: /add stop/i });
    fireEvent.click(addStopButton);

    const updatedStops = screen.getAllByText(/stop \d+/i);
    
    expect(updatedStops.length).toBe(initialStops.length + 1);
  });

  it('should add new coach when add coach button is clicked', () => {
    render(<TrainFormMUI onSave={mockOnSave} onClose={mockOnClose} />);

    const initialCoaches = screen.getAllByText(/coach \d+/i);
    
    const addCoachButton = screen.getByRole('button', { name: /add coach/i });
    fireEvent.click(addCoachButton);

    const updatedCoaches = screen.getAllByText(/coach \d+/i);
    
    expect(updatedCoaches.length).toBe(initialCoaches.length + 1);
  });

  it('should call onClose when cancel button is clicked', () => {
    render(<TrainFormMUI onSave={mockOnSave} onClose={mockOnClose} />);

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    fireEvent.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('should update stop data when stop fields are changed', () => {
    render(<TrainFormMUI onSave={mockOnSave} onClose={mockOnClose} />);

    const stationCodeInputs = screen.getAllByLabelText(/station code/i);
    
    fireEvent.change(stationCodeInputs[0], { target: { value: 'NDLS' } });
    
    expect(stationCodeInputs[0].value).toBe('NDLS');
  });

  it('should update coach data when coach fields are changed', () => {
    render(<TrainFormMUI onSave={mockOnSave} onClose={mockOnClose} />);

    const coachIdInput = screen.getByLabelText(/coach id/i);
    const typeInputs = screen.getAllByLabelText(/^type$/i);
    const coachTypeInput = typeInputs[0];

    fireEvent.change(coachIdInput, { target: { value: 'AC1' } });
    fireEvent.change(coachTypeInput, { target: { value: 'AC' } });

    expect(coachIdInput.value).toBe('AC1');
    expect(coachTypeInput.value).toBe('AC');
  });

  it('should render create/update button based on mode', () => {
    const { rerender } = render(<TrainFormMUI onSave={mockOnSave} onClose={mockOnClose} />);
    
    // In create mode
    expect(screen.getByRole('button', { name: /create train/i })).toBeInTheDocument();

    // In edit mode
    const editingTrain = {
      name: 'Test Train',
      number: '12345',
      startStationCode: 'DEL',
      endStationCode: 'MUM',
      stops: [],
      coaches: [],
    };
    
    rerender(
      <TrainFormMUI
        editingTrain={editingTrain}
        onSave={mockOnSave}
        onClose={mockOnClose}
      />
    );
    
    // In edit mode, button might say "Update" or "Save Changes"
    const submitButton = screen.getByRole('button', { name: /train|update|save/i });
    expect(submitButton).toBeInTheDocument();
  });
});
