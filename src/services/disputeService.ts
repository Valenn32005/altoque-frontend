import { disputeServiceReal, type DisputeService } from './disputeService.real';
import { disputeServiceMock } from './disputeService.mock';

const useMock = import.meta.env.VITE_ENABLE_MOCK_API === 'true';

export const disputeService: DisputeService = useMock
  ? disputeServiceMock
  : disputeServiceReal;

export type { DisputeService };
