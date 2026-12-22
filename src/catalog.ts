import seed from './stories.json';
import starting from './stories-starting.json';
import growing from './stories-growing.json';
import stretching from './stories-stretching.json';
import manifest from './catalog-expansion.json';
import type {Story} from './types';

const expansion = new Map(manifest.map(item=>[item.id,item]));
/** Original English passages. Practice groups are not standardized grade scores. */
export const storyCatalog: Story[] = ([...seed,...starting,...growing,...stretching] as Story[]).map(story=>{
 const metadata=expansion.get(story.id);
 return metadata ? {...story,setting:metadata.setting,region:metadata.region,genre:metadata.genre as 'Fiction'|'Nonfiction'} : story;
});
