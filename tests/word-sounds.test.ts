import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { normalize, tokenize } from '../src/reading-engine.ts';
import { soundsLike } from '../src/word-sounds.ts';

const pairs = (text: string) => text.trim().split(/\s+/).flatMap(entry => {
  const [printed, heard] = entry.split(':');
  return heard.split(',').map(word => [printed, word] as const);
});

test('a word said the way a family or community says it counts as the printed word', () => {
  const accepted = {
    'th sounds': `with:wit,whiff,wif this:dis they:day,dey then:den that:dat them:then,dem three:tree,free think:tink,sink
      thing:ting,thin,thang thank:tank mouth:mouf,mouse tooth:toof,toot both:boat bath:bat birthday:birfday brother:brudder,bruvver`,
    'endings that soften or drop': `cold:coal,cole test:tess hand:han west:wes left:lef desk:des just:jus past:pass mist:miss find:fine wind:win
      old:ole told:toll nest:ness last:lass jump:jum asked:ask,ast friends:friend friend:fren bed:bet bag:back pig:pick twenty:twenny winter:winner`,
    'word endings some varieties leave off': 'jumped:jump walked:walk wanted:want dogs:dog walks:walk trees:tree plays:play boxes:box',
    'r and l after a vowel': 'sister:sista door:dough four:foe more:mo your:yo floor:flow store:stow car:cah help:hep school:scoo cold:code',
    'vowels': `pen:pin ten:tin when:win caught:cot dawn:don ride:rod time:tom my:ma oil:all ship:sheep sit:seat it:eat live:leave chip:cheap
      hit:heat cat:cot,cut luck:lock pull:pool late:let paper:pepper our:are`,
    'consonants from other home languages': `very:berry vote:boat vest:best park:bark chip:ship chair:share watch:wash shoes:choose yes:jess yellow:jello jam:yam
      eyes:ice zoo:sue some:son home:hone sing:sin stop:estop hat:at house:ouse eat:heat egg:heg`,
    'young speech': 'rabbit:wabbit run:won light:white,yight red:wed sun:thun ship:sip',
    'everyday forms': `ask:axe,ax,acts,aks library:liberry because:cause,cuz going:goin running:runnin the:da of:a and:an about:bout water:wadder
      better:bedder writer:rider street:skreet children:chirren little:liddle,lil something:sumthin nothing:nuttin`,
    'same sound, other spelling': 'their:there two:to,too for:four sea:see knight:night flour:flower through:threw one:won would:wood here:hear',
    'short and long forms': 'its:itis dont:donot cannot:cant im:iam wouldnt:wouldnot',
  };
  for (const [pattern, text] of Object.entries(accepted)) for (const [printed, heard] of pairs(text)) {
    assert.ok(soundsLike(printed, heard), `${pattern}: ${printed} said as "${heard}"`);
  }
});

test('a different word can still be noticed for practice', () => {
  for (const [printed, heard] of pairs(`horse:house house:horse ship:shop bit:bite hop:hope cap:cape pin:pine plant:planet planet:plant went:want
    was:saw saw:was on:no for:from from:form there:where where:there this:that that:what what:that run:rain come:came said:sad like:look look:like
    quiet:quite quit:quiet through:though thought:through very:every ever:never big:dig dog:bog black:back play:pay stop:top frog:fog slip:sip
    tree:tea green:queen little:letter kitten:kitchen pond:pound river:driver garden:guard water:waiter pretty:party small:smell window:winter
    grandmother:mother breakfast:basket beautiful:because carefully:careful together:tomorrow different:difficult rabbit:robot bird:bread
    first:fast story:store kite:kit gave:give made:mad hid:hide work:walk how:who after:other again:against under:until`)) {
    assert.equal(soundsLike(printed, heard), false, `${printed} is not "${heard}"`);
  }
  assert.equal(soundsLike('', 'a'), false);
  assert.equal(soundsLike('a', ''), false);
});

test('every story word counts as itself, and the list keeps speech words out of the source', () => {
  const src = new URL('../src/', import.meta.url);
  const files = readdirSync(src).filter(name => /^stories.*\.json$/.test(name));
  assert.equal(files.length, 4);
  for (const file of files) for (const story of JSON.parse(readFileSync(new URL(file, src), 'utf8'))) {
    for (const word of story.paragraphs.flatMap(tokenize).map(normalize).filter(Boolean)) assert.ok(soundsLike(word, word), word);
  }
  // Names and rare words are compared by the usual sound of their letters.
  for (const [printed, heard] of [['niko', 'nico'], ['amina', 'ameena'], ['mateo', 'matteo'], ['rinsed', 'rinse'], ['kwame', 'quame']]) {
    assert.ok(soundsLike(printed, heard), printed + ' ' + heard);
  }
});
