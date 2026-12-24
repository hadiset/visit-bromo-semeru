// Plan your visit entry: ANI-013 entry/exit through the motion module (GSAP core only, FE-023)
import { initTransitions } from './motion/transitions';

initTransitions();
(window as Window & { __vbsMotion?: boolean }).__vbsMotion = true;
