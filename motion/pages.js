import {start} from './paper.js';
import lift from './lift.js';

start((page,quiet)=>{if(!quiet)lift(page)});
