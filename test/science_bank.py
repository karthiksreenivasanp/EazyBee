"""Read the authored answer keys in the test runner. Never bundle test keys in a student profile."""
import subprocess,json
def question_bank():
    return json.loads(subprocess.check_output(["node","--input-type=module","-e","""
import data from './public/data/content.json' with {type:'json'};
import {C,useBundle} from './public/content.js';
import {questionsFor,promptFor} from './public/science/adaptive.js';
useBundle(data);
const ids=[...C.lessons.keys()].flatMap(sec=>questionsFor(sec).map(x=>x.id));
console.log(JSON.stringify(Object.fromEntries(ids.map(id=>[id,promptFor(id)]))));
"""],text=True))
