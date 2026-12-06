const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const base = '.understand-anything';
const stage = __dirname;
const inter = path.join(stage, base, 'intermediate');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const extras = read(path.join(inter, 'assembled-graph.json'));
const baseline = read(path.join(base, 'knowledge-graph.json'));
const scan = read(path.join(inter, 'scan-result.json'));
const ids = new Map(extras.nodes.map(n => [n.id,n]));
const filePrefixes = ['file','config','document','service','pipeline','table','schema','resource','endpoint'];
const layerRaw = read(path.join(inter, 'layers.json'));
const tourRaw = read(path.join(inter, 'tour.json'));
function normalizeRefs(refs) {
  return [...new Set(refs.map(ref => typeof ref === 'string' ? ref : ref.id)
    .map(ref => ids.has(ref) ? ref : filePrefixes.map(prefix => prefix + ':' + ref).find(candidate => ids.has(candidate)))
    .filter(Boolean))];
}
const layers = (layerRaw.layers ?? layerRaw).map(layer => ({
  id: layer.id ?? 'layer:' + layer.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  name: layer.name,
  description: layer.description,
  nodeIds: normalizeRefs(layer.nodeIds ?? layer.nodes),
}));
const tour = (tourRaw.steps ?? tourRaw.tour ?? tourRaw).sort((a,b)=>a.order-b.order).map((step,i) => ({
  order:i+1,
  title:step.title,
  description:step.description ?? step.whyItMatters,
  nodeIds: normalizeRefs(step.nodeIds ?? step.nodesToInspect),
  ...(step.languageLesson ? {languageLesson:step.languageLesson} : {}),
}));
const allowedImports = (src,tgt) => scan.importMap[src]?.includes(tgt) ?? false;
const edges = extras.edges.filter(e => e.type !== 'imports' || allowedImports(ids.get(e.source).filePath,ids.get(e.target).filePath));
const removedStaleImports = extras.edges.length - edges.length;
const edgeKeys = new Set(edges.map(e => [e.source,e.type,e.target].join('\0')));
const importPairs = new Set(edges.filter(e=>e.type==='imports').map(e=>[ids.get(e.source).filePath,ids.get(e.target).filePath].join('\0')));
const fileRoots = new Map();
for(const n of extras.nodes) {
  if (!n.filePath || !filePrefixes.includes(n.type)) continue;
  if (!fileRoots.has(n.filePath) || n.id === n.type + ':' + n.filePath) fileRoots.set(n.filePath,n.id);
}
let supplementedImports = 0;
for(const [src,targets] of Object.entries(scan.importMap)) {
  if (!fileRoots.has(src)) continue;
  for(const tgt of targets) {
    const pair = [src,tgt].join('\0');
    if(src===tgt || !fileRoots.has(tgt) || importPairs.has(pair)) continue;
    const source = fileRoots.get(src), target = fileRoots.get(tgt);
    edges.push({source,target,type:'imports',direction:'forward',weight:0.7});
    edgeKeys.add([source,'imports',target].join('\0'));
    importPairs.add(pair);
    supplementedImports++;
  }
}
const correctionsPath = path.join(inter,'review-fixes.json');
if (fs.existsSync(correctionsPath)) {
  const corrections = read(correctionsPath);
  for (const edge of corrections.addEdges ?? []) {
    const key = [edge.source,edge.type,edge.target].join('\0');
    assert(ids.has(edge.source) && ids.has(edge.target), 'Invalid review fix endpoint ' + key);
    if (!edgeKeys.has(key)) {edges.push(edge);edgeKeys.add(key);}
  }
}
const final = {
  ...baseline,
  project: {
    ...baseline.project,
    analyzedAt: new Date().toISOString(),
    gitCommitHash: read(path.join(stage, 'fingerprint-input.json')).gitCommitHash,
  },
  nodes: extras.nodes,
  edges, layers, tour,
};
fs.writeFileSync(path.join(stage,'knowledge-graph.json'),JSON.stringify(final,null,2)+'\n');
console.log(JSON.stringify({nodes:ids.size,edges:edges.length,removedStaleImports,supplementedImports,layers:layers.length,tour:tour.length}));
