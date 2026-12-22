/**
 * Draft sequence for the lessons after the first fifteen. APPEND only: the first fifteen
 * keep their positions because worksheet pages and saved progress use them.
 * A literacy specialist must review order, sounds and dialect notes before release.
 * [id, title, focus, model, guide, target A, target B, paper word]
 */
export const nextUnits = [
  ['ff', 'Double letters ff, ll, ss', 'll', 'h.i.ll', 'b.e.ll', 'k.i.ss', 'p.u.ff', 'm.e.ss'],
  ['th', 'The th sound', 'th', 'th.i.n', 'th.i.ck', 'b.a.th', 'm.o.th', 'th.u.d'],
  ['wh', 'Words with wh', 'wh', 'wh.i.z', 'wh.a.m', 'wh.e.n', 'wh.i.p', 'wh.i.s.k'],
  ['rb', 'Blends with r', 'r', 'c.r.a.b', 'd.r.o.p', 'g.r.i.n', 'f.r.o.g', 't.r.i.p'],
  ['eb', 'Ending blends', 'n.d', 'h.a.n.d', 's.a.n.d', 't.e.n.t', 'l.a.m.p', 'j.u.m.p'],
  ['tch', 'The tch ending', 'tch', 'c.a.tch', 'm.a.tch', 'p.a.tch', 'd.i.tch', 'p.i.tch'],
  ['dge', 'The dge ending', 'dge', 'b.a.dge', 'e.dge', 'b.r.i.dge', 'f.u.dge', 'j.u.dge'],
  ['ae', 'Long a with silent e', 'a_e', 'm.a_e.k', 't.a_e.k', 'c.a_e.k', 'g.a_e.t', 'l.a_e.k'],
  ['ie', 'Long i with silent e', 'i_e', 'b.i_e.k', 'h.i_e.k', 'k.i_e.t', 'd.i_e.m', 't.i_e.m'],
  ['oe', 'Long o with silent e', 'o_e', 'h.o_e.m', 'd.o_e.m', 'r.o_e.p', 'b.o_e.n', 'n.o_e.t'],
  ['ue', 'Long u with silent e', 'u_e', 'c.u_e.t', 'c.u_e.b', 'm.u_e.t', 'f.u_e.m', 'm.u_e.l'],
  ['ea', 'Long e with ea', 'ea', 's.ea.t', 'm.ea.t', 'l.ea.f', 'b.ea.n', 't.ea.m'],
  ['ay', 'Long a with ay', 'ay', 'd.ay', 's.ay', 'p.l.ay', 't.r.ay', 'h.ay'],
  ['igh', 'Long i with igh', 'igh', 'n.igh.t', 'l.igh.t', 'r.igh.t', 'f.l.igh.t', 'h.igh'],
  ['ow', 'Long o with ow', 'ow', 's.n.ow', 'g.r.ow', 'b.l.ow', 'th.r.ow', 'sh.ow'],
  ['ar', 'The ar sound', 'ar', 'c.ar.t', 'p.ar.t', 'b.ar.n', 'y.ar.d', 'd.ar.k'],
  ['or', 'The or sound', 'or', 'f.or.k', 'c.or.k', 'c.or.n', 's.t.or.m', 'p.or.ch'],
  ['ir', 'The ir sound', 'ir', 'b.ir.d', 'g.ir.l', 'sh.ir.t', 's.k.ir.t', 'th.ir.d'],
  ['ur', 'The ur sound', 'ur', 't.ur.n', 'b.ur.n', 's.ur.f', 'h.ur.t', 'c.ur.l'],
  ['ou', 'The ou sound', 'ou', 'ou.t', 'sh.ou.t', 'c.l.ou.d', 'l.ou.d', 's.ou.th'],
  ['oi', 'The oi sound', 'oi', 'c.oi.n', 'j.oi.n', 'b.oi.l', 's.oi.l', 'p.oi.n.t'],
  ['aw', 'The aw sound', 'aw', 's.aw', 'p.aw', 'c.l.aw', 'd.r.aw', 'y.aw.n'],
] as const;
