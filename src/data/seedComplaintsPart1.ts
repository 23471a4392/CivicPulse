import type { AdminRemark, ComplaintStatus, IssueCategory } from '@/types';

export interface SeedComplaintSpec {
  seq: number;
  citizenId: string;
  citizenName: string;
  contactNumber: string;
  title: string;
  description: string;
  citizenSuggestedCategory?: IssueCategory;
  location: string;
  ward: string;
  status: ComplaintStatus;
  createdHoursAgo: number;
  resolvedAfterHours?: number;
  remarks?: Array<{ author: string; text: string; hoursAfterCreate: number }>;
  manualOverride?: {
    note: string;
    adminName: string;
  };
}

export const SEED_COMPLAINTS_PART_1: SeedComplaintSpec[] = [
  {
    seq: 1,
    citizenId: 'cit-ananya',
    citizenName: 'Ananya Reddy',
    contactNumber: '9876543210',
    title: 'Large pothole near Station Road junction causing accidents',
    description:
      'A deep pothole nearly 4 feet wide has opened up on the main road right before the Station Road bus stop. Two-wheelers skidded twice this morning causing minor injuries during rush hour.',
    location: 'Opposite Railway East Gate Bus Stop',
    ward: 'Ward 2 - Station Road',
    status: 'In Progress',
    createdHoursAgo: 32,
    remarks: [
      {
        author: 'Eng. Kavitha Rao',
        text: 'Traffic cones placed; cold-mix repair crew dispatched for urgent patch stabilization.',
        hoursAfterCreate: 8,
      },
    ],
  },
  {
    seq: 2,
    citizenId: 'cit-rohan',
    citizenName: 'Rohan Kulkarni',
    contactNumber: '9822014455',
    title: 'Road cave-in and pothole near Station Road railway gate',
    description:
      'Severe asphalt damage and a large pothole beside the Station Road bus stop is forcing buses into oncoming traffic. High accident risk for commuters.',
    location: 'Station Road East Gate Approach',
    ward: 'Ward 2 - Station Road',
    status: 'Assigned',
    createdHoursAgo: 18,
  },
  {
    seq: 3,
    citizenId: 'cit-meera',
    citizenName: 'Meera Nair',
    contactNumber: '9845123490',
    title: 'Damaged footpath tiles outside Government Hospital',
    description:
      'Uneven concrete slabs on the footpath make wheelchair and elderly access difficult near the hospital outpatient entrance.',
    location: 'Hospital Main Gate Walkway',
    ward: 'Ward 10 - Civic Center',
    status: 'Assigned',
    createdHoursAgo: 14,
  },
  {
    seq: 4,
    citizenId: 'cit-ext-1',
    citizenName: 'Karthik Subramanian',
    contactNumber: '9811456723',
    title: 'Cracked asphalt near Greenfield park corner',
    description:
      'Minor surface cracks and loose gravel along the inner residential lane turning into Greenfield colony park. Slow traffic affected.',
    location: '3rd Cross, Greenfield Park Gate',
    ward: 'Ward 3 - Greenfield Colony',
    status: 'Resolved',
    createdHoursAgo: 420,
    resolvedAfterHours: 64,
    remarks: [
      {
        author: 'Eng. Kavitha Rao',
        text: 'Bitumen crack sealing completed and loose aggregate cleared.',
        hoursAfterCreate: 64,
      },
    ],
  },
  {
    seq: 5,
    citizenId: 'cit-ext-2',
    citizenName: 'Deepa Joshi',
    contactNumber: '9833290041',
    title: 'Sinkhole widening near Industrial Estate flyover',
    description:
      'Dangerous road sinkhole forming beneath heavy truck lane on the Industrial Estate highway ramp. Needs immediate barricade to prevent fatal accident.',
    location: 'Flyover Ramp Pillar 14',
    ward: 'Ward 6 - Industrial Estate',
    status: 'Submitted',
    createdHoursAgo: 19,
  },
  {
    seq: 6,
    citizenId: 'cit-ext-3',
    citizenName: 'Prakash Verma',
    contactNumber: '9899011223',
    title: 'Broken speed breaker markings on University road',
    description:
      'Faded paint on the main road speed breaker outside the college gate makes it hard to spot for cyclists at night.',
    location: 'University Enclave South Gate',
    ward: 'Ward 8 - University Enclave',
    status: 'Resolved',
    createdHoursAgo: 880,
    resolvedAfterHours: 48,
    remarks: [
      {
        author: 'Eng. Kavitha Rao',
        text: 'Repainted thermoplastic zebra and speed-breaker warning stripes.',
        hoursAfterCreate: 48,
      },
    ],
  },
  {
    seq: 7,
    citizenId: 'cit-meera',
    citizenName: 'Meera Nair',
    contactNumber: '9845123490',
    title: 'Garbage overflow behind Central Market vegetable block',
    description:
      'Community bins have been overflowing with rotting organic waste for three days. Foul smell, flies, and stray cattle are blocking the market lane.',
    location: 'Central Market Gate 3 Loading Bay',
    ward: 'Ward 1 - Central Market',
    status: 'In Progress',
    createdHoursAgo: 38,
    remarks: [
      {
        author: 'Rajeshwari Iyer',
        text: 'Compactor vehicle assigned for afternoon clearance; requested extra bin container.',
        hoursAfterCreate: 12,
      },
    ],
  },
  {
    seq: 8,
    citizenId: 'cit-ext-4',
    citizenName: 'Sandeep Bansal',
    contactNumber: '9871122334',
    title: 'Overflowing trash bin and waste heap at Central Market',
    description:
      'Huge garbage pile rotting behind the Central Market vegetable lane. Waste has not been collected since Tuesday and foul odor is spreading to shops.',
    location: 'Vegetable Block Rear Alley, Central Market',
    ward: 'Ward 1 - Central Market',
    status: 'AI Analyzed',
    createdHoursAgo: 20,
  },
  {
    seq: 9,
    citizenId: 'cit-ext-5',
    citizenName: 'Nandini Rao',
    contactNumber: '9866443322',
    title: 'Illegal plastic waste dumping near Nehru Nagar school',
    description:
      'Construction debris and plastic rubbish dumped beside the primary school wall. Attracting mosquitoes and forcing children onto the road.',
    location: 'Nehru Nagar Govt School East Wall',
    ward: 'Ward 5 - Nehru Nagar',
    status: 'Assigned',
    createdHoursAgo: 26,
  },
  {
    seq: 10,
    citizenId: 'cit-ext-6',
    citizenName: 'Imran Qureshi',
    contactNumber: '9840998811',
    title: 'Missed household garbage pickup in Hillside Avenue',
    description:
      'Single lane missed morning dry-waste collection truck on Friday. Residents kept segregated bags covered outside gates.',
    location: 'Lane 7, Hillside Avenue',
    ward: 'Ward 11 - Hillside Avenue',
    status: 'Resolved',
    createdHoursAgo: 220,
    resolvedAfterHours: 18,
    remarks: [
      {
        author: 'Rajeshwari Iyer',
        text: 'Substitute auto-tipper cleared Lane 7 dry waste and logged route check.',
        hoursAfterCreate: 18,
      },
    ],
  },
  {
    seq: 11,
    citizenId: 'cit-ananya',
    citizenName: 'Ananya Reddy',
    contactNumber: '9876543210',
    title: 'Burst water pipeline gushing on Tech Park Corridor',
    description:
      'High-pressure drinking water pipe burst near the main junction causing severe water wastage and road flooding. Entire apartment complex has low pressure.',
    location: 'Tech Park Phase 2 Main Junction',
    ward: 'Ward 12 - Tech Park Corridor',
    status: 'Assigned',
    createdHoursAgo: 15,
  },
  {
    seq: 12,
    citizenId: 'cit-ext-7',
    citizenName: 'Harsha Vardhan',
    contactNumber: '9880223344',
    title: 'Drinking water contamination near Old Town Square',
    description:
      'Tap water has turned muddy with foul sewage smell since morning across entire Old Town colony. Possible emergency pipeline contamination affecting hundreds of households.',
    location: 'Old Town Overhead Tank Feeder Line',
    ward: 'Ward 7 - Old Town Square',
    status: 'In Progress',
    createdHoursAgo: 16,
    remarks: [
      {
        author: 'Suresh Menon',
        text: 'Sample sent to lab; valve section isolated and emergency tanker dispatched.',
        hoursAfterCreate: 4,
      },
    ],
  },
  {
    seq: 13,
    citizenId: 'cit-rohan',
    citizenName: 'Rohan Kulkarni',
    contactNumber: '9822014455',
    title: 'Slow valve drip at Lakeview East park tap',
    description:
      'Minor dripping leak from the public drinking water valve beside the walking track. Needs washer replacement.',
    location: 'Lakeview East South Pavilion',
    ward: 'Ward 4 - Lakeview East',
    status: 'AI Analyzed',
    createdHoursAgo: 28,
  },
  {
    seq: 14,
    citizenId: 'cit-ext-8',
    citizenName: 'Lakshmi Narayanan',
    contactNumber: '9849112200',
    title: 'Broken water supply main near Nehru Nagar bus stop',
    description:
      'Major underground pipeline leakage flooding the bus stop bay for two days. No water pressure in adjacent houses.',
    location: 'Nehru Nagar Main Bus Stop',
    ward: 'Ward 5 - Nehru Nagar',
    status: 'Resolved',
    createdHoursAgo: 620,
    resolvedAfterHours: 29,
    remarks: [
      {
        author: 'Suresh Menon',
        text: 'Replaced cracked 150mm cast-iron coupling and restored pressure.',
        hoursAfterCreate: 29,
      },
    ],
  },
  {
    seq: 15,
    citizenId: 'cit-ext-9',
    citizenName: 'Vivek Malhotra',
    contactNumber: '9818004455',
    title: 'No water supply in Riverfront West apartments',
    description:
      'Entire block of 180 apartments has received zero municipal water supply for over 36 hours without prior shutdown notice.',
    location: 'Riverfront West Block C–F',
    ward: 'Ward 9 - Riverfront West',
    status: 'Resolved',
    createdHoursAgo: 310,
    resolvedAfterHours: 14,
    remarks: [
      {
        author: 'Suresh Menon',
        text: 'Air-lock cleared in riverfront booster valve; full pressure restored.',
        hoursAfterCreate: 14,
      },
    ],
  },
];

export type { AdminRemark };
