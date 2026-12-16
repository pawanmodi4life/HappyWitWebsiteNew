// Populate untouched launch fields once. An editor can still remove or replace any value.
const home='https://www.happywitevents.com/'
export const copy={
  title:'Corporate Events & Exhibition Stall Design in Delhi | HappyWit',
  desc:'HappyWit plans corporate events and product launches, designs and builds exhibition stalls, and produces event films and live AV in Delhi NCR and Mumbai.',
  topics:'Corporate event management, exhibition stall design and fabrication, product launches, conferences, brand activations, event films, creative AV, show calling',
  socialTitle:'HappyWit Events | Corporate events, exhibitions and creative AV',
  socialDesc:'Planning a launch, conference or exhibition? HappyWit designs the space, produces the films and runs the live show.',
  socialImage:home+'studio/assets/cred-01.webp',
  socialAlt:'HappyWit Events cover with a conference stage, a product display, guests and a live production team.',
  heroAlt:'A presenter speaks on a blue stage while guests meet at a product display and a crew films the event.',
  studioAlt:'A designer shows how the same blue and orange artwork appears on a conference stage and an exhibition stand.',
  service0Alt:'A presenter on a conference stage, with an audience and a production operator at the mixing desk.',
  service1Alt:'A video editor and a designer review motion graphics and a storyboard beside a studio camera.',
  service2Alt:'A blue and orange exhibition stand with product displays, a demo screen, a reception desk and meeting space.',
  faqImage:home+'studio/assets/faq.webp',
  faqAlt:'A HappyWit designer at a laptop with question and answer bubbles.',
  videoDesc:'The HappyWit Story introduces the New Delhi studio behind corporate events, exhibition stands and creative AV, and its approach to human creativity, AI and emotion.',
  videoPoster:home+'images/hero/home-video-poster.webp',
  videoDate:'2026-11-04',
  videoSeconds:'30',
  answerIntro:'For a proposal, send your event date, city, audience size and budget range. For an exhibition, include the stall dimensions and the organiser’s floor plan.',
  orgDescription:'HappyWit Events is an event experience studio based in New Delhi, India. Its team plans corporate events and product launches, designs and builds exhibition stands, produces films and presentations, and coordinates live shows.',
  expertise:'Corporate event planning and production, conference stage design, product launches, employee engagement, brand activations, exhibition stall design and fabrication, 3D visualisation, event films and motion graphics, live show calling',
  region:'Delhi',
  areas:'Delhi NCR, Mumbai'
}

const answers=[
  'HappyWit is a New Delhi event studio. We plan and produce corporate events, design and build exhibition stands, and create films, presentations and live screen content. Our team can also coordinate the show on site.',
  'An exhibition stall design includes a floor plan, 3D views, branding, product displays, lighting and space for meetings. The stand size, open sides and organiser’s rules determine the layout. HappyWit also handles fabrication and installation when included in the brief.',
  'Yes. HappyWit plans conferences, leadership meetings, employee events and product launches. For a launch, we can develop the reveal, design the stage, produce the launch film and rehearse the live cues with your speakers.',
  'AI can help a team turn audience questions into discussion topics, explore personalised activities and visualise an event space before production. At HappyWit, our creative team reviews the ideas and decides what fits the audience and the occasion.',
  'Event AV content includes presentations, films, animations and screen graphics. Show calling is the live coordination of sound, lighting, video and stage cues. For example, the show caller cues the launch film as the presenter finishes speaking.',
  'Ask each agency for a layout, 3D views, material specifications and an itemised quote for the same floor plan. Check who handles venue approvals, transport, fabrication, power, AV, installation and dismantling. Ask to see work for a similar stand size and product category.',
  'A technology booth needs a clear product message, a working demo and room for visitors to watch without blocking the aisle. Plan power, connectivity, ventilation and equipment access with the technical team. Reserve space for sales conversations after the demo.',
  'Share the objective, audience, guest count, city, date, venue status and budget range. Include brand guidelines, available artwork and your approval deadline. For an exhibition, add the stall plan, open sides, product dimensions and venue rules.',
  'The main costs are venue or stall size, guest count, duration, fabrication, AV equipment, content production, staffing and logistics. Ask for an itemised estimate that identifies taxes, transport, installation and exclusions so you can compare proposals fairly.',
  'Return on Experiences (ROX) measures how an event changes what guests remember and do. For a product launch, you might track demo participation, product recall and follow-up meetings. Choose the measures before the event so you can compare the results with your objectives.'
]
export function populate(data,original){
  if(data.searchEdition===1)return data
  const result={...data,searchEdition:1}
  for(const [key,value] of Object.entries(copy)){
    if(key.startsWith('video')&&data.film!==original.film){result[key]??='';continue}
    if(key==='socialAlt'&&data.socialImage){result[key]??='';continue}
    if(data[key]===original[key]||data[key]===undefined)result[key]=value
  }
  if(Array.isArray(data.faq))result.faq=data.faq.map(item=>{
    const i=original.faq.findIndex(f=>f.q===item?.q&&f.a===item?.a)
    return answers[i]?{...item,a:answers[i]}:item
  })
  return result
}
