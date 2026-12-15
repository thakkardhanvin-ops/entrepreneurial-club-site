import {start} from './paper.js?v=$Format:%H$';
import lift from './lift.js?v=$Format:%H$';

start((page,quiet)=>{if(!quiet)lift(page)});
