// Collector guides (editorial content layer). Plain data so new guides are easy to add.
export const GUIDES = [
  {
    slug: 'spot-fake-vintage-toys',
    title: 'How to spot a fake vintage toy',
    summary: 'Five checks that separate a genuine 1980s or 1990s toy from a modern reproduction.',
    category: 'Buying', minutes: 4, tint: '#FDEBE3',
    sections: [
      ['Check the copyright stamp', 'Genuine vintage toys usually carry a moulded year and manufacturer mark, often on the back, foot or under a panel. Reproductions often have blurred, missing or wrongly dated stamps.'],
      ['Compare the plastic and paint', 'Original plastic has a consistent colour and slight age yellowing on white parts. Very bright, glossy or uneven paint can indicate a recent copy.'],
      ['Look at screws and rivets', 'Many older toys use specific screw types or rivets. Phillips screws on a toy that originally used rivets is a warning sign.'],
      ['Ask for more photos', 'Use Re:Play chat to request close-ups of stamps, joints and any packaging. Honest sellers are happy to help.'],
      ['Buy from rated sellers', 'Verified sellers with good ratings have a track record. If something feels wrong, report the listing.'],
    ],
  },
  {
    slug: 'caring-for-vintage-toys',
    title: 'Caring for vintage toys and parts',
    summary: 'Simple storage and cleaning habits that keep plastic, rubber and stickers in good condition.',
    category: 'Collecting', minutes: 3, tint: '#E3F4EA',
    sections: [
      ['Keep them out of sunlight', 'UV light fades colours and makes plastic brittle. Display shelves away from windows, or use UV-filtering cases.'],
      ['Mind the humidity', 'Malaysian humidity can cause mould on boxes and rust on metal parts. Silica gel packs in storage boxes help a lot.'],
      ['Clean gently', 'Use lukewarm water, mild soap and a soft brush. Never soak toys with stickers or electronics.'],
      ['Remove batteries', 'Leaking batteries are the most common reason electronic toys stop working. Store them separately.'],
    ],
  },
  {
    slug: 'complete-an-incomplete-toy',
    title: 'Completing an incomplete toy, step by step',
    summary: 'Use the parts finder, Want-to-Buy alerts and the Wanted board to track down a missing piece.',
    category: 'Re:Play tips', minutes: 3, tint: '#FFF3C7',
    sections: [
      ['Identify the exact part', 'Note the toy name, version and the part (for example “Optimus Prime G1, right arm”). Photos of your toy help sellers confirm compatibility.'],
      ['Check the toy page', 'Open the toy from Explore to see every part currently listed and which parts other collectors are also looking for.'],
      ['Create a Want-to-Buy alert', 'If the part is not listed, create an alert with your budget. You are notified as soon as a matching part appears.'],
      ['Negotiate and buy safely', 'Make an offer if the listing is negotiable, then pay through Re:Play so your order is tracked.'],
    ],
  },
  {
    slug: 'ship-toys-safely',
    title: 'Shipping toys and small parts safely',
    summary: 'Packing tips for sellers so items arrive in the condition they were listed.',
    category: 'Selling', minutes: 3, tint: '#E6EEFC',
    sections: [
      ['Bag small parts', 'Put each small part in its own zip bag and label it. Loose parts get lost or scratched in transit.'],
      ['Use a rigid box', 'Envelopes crush easily. A small box with bubble wrap or crumpled paper protects joints and boxes.'],
      ['Protect collector boxes', 'Wrap the original box in plastic and place it inside a larger shipping box so the corners stay sharp.'],
      ['Add tracking straight away', 'Mark the order as shipped with the courier and tracking number so the buyer can follow it.'],
    ],
  },
];

export const findGuide = (slug) => GUIDES.find(g => g.slug === slug);
