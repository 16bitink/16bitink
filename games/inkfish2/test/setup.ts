import { INKFISH2_PAID_LEVELS } from '../content/paid';
import { installPaid } from '../src/levels/chapters';

// Every test sees the whole game, as an owner does.
installPaid(INKFISH2_PAID_LEVELS);
