import { jungleAssets, questions } from '../jungle/world';
import cityBg from './assets/city.jpg';
import cityHudPanel from './assets/city-hud-panel.png';
import citySquareBoard from './assets/city-square-board.png';
import basketballBall from './assets/basketball-ball.png';
import basketballHoop from './assets/basketball-hoop.png';
import cityCrate from './assets/city-crate.png';
import cityUtilityBox from './assets/city-utility-box.png';
import cityDumpster from './assets/city-dumpster.png';
import cityCone from './assets/city-cone.png';

// Metro City assets: dedicated skyline background, urban transit HUD/review boards, court & street sprites.
export const cityAssets = {
  ...jungleAssets,
  forest: cityBg,
  hudScorePanel: cityHudPanel,
  hudSquareBoard: citySquareBoard,
  basketballBall,
  basketballHoop,
  cityCrate,
  cityUtilityBox,
  cityDumpster,
  cityCone
};

export { questions };
