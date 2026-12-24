// Home entry: motion module (CMP-016) and analytics (CMP-017)
import './motion/home';
import { watchReachedEnd } from './analytics';

watchReachedEnd(document.querySelector('[data-cta]'));
