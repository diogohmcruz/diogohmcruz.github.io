import type { CV } from './schema';

// Invented content: every company, school and link here is fictional.
export const cv: CV = {
  name: 'Diogo Cruz',
  title: 'Principal Engineer',
  summary:
    'Principal Engineer who designs event-driven systems with Java, Spring, Apache Kafka and PostgreSQL. ' +
    'I turn unclear requirements into small services with explicit contracts, predictable failure modes and ' +
    'dashboards that people trust. I mentor engineers and write the decisions down.',
  location: 'Lisbon, Portugal (remote friendly)',
  links: [
    { label: 'Website', url: 'https://example.com/diogocruz' },
    { label: 'Code', url: 'https://example.com/diogocruz/code' },
    { label: 'Email', url: 'mailto:diogo.cruz@example.com' },
  ],
  experience: [
    {
      role: 'Principal Engineer',
      company: 'Nebula Freight Labs',
      period: '2022 - Present',
      highlights: [
        'Set the architecture of an event backbone on Kafka that carries shipment events for 40 services.',
        'Introduced the transactional outbox pattern with PostgreSQL to remove lost and duplicate events.',
        'Reduced p99 latency of the pricing API from 900 ms to 180 ms through query and index redesign.',
        'Lead the design review forum and mentor six senior engineers.',
      ],
    },
    {
      role: 'Staff Software Engineer',
      company: 'Lanternfish Payments',
      period: '2018 - 2022',
      highlights: [
        'Split a Java monolith into Spring Boot services, with no planned downtime.',
        'Built idempotent Kafka consumers and a replay tool for safe recovery after incidents.',
        'Partitioned a 2 TB PostgreSQL ledger and automated its retention.',
      ],
    },
    {
      role: 'Senior Software Engineer',
      company: 'Copperleaf Health Systems',
      period: '2015 - 2018',
      highlights: [
        'Delivered Spring services for appointment scheduling across 120 clinics.',
        'Added contract tests and continuous delivery, which moved releases from monthly to daily.',
      ],
    },
    {
      role: 'Software Engineer',
      company: 'Tidewater Pixel Studio',
      period: '2012 - 2015',
      highlights: ['Developed Java back ends and reporting jobs on PostgreSQL for retail clients.'],
    },
  ],
  projects: [
    {
      name: 'Outbox Relay',
      description: 'A small library that publishes PostgreSQL outbox rows to Kafka in order, per aggregate.',
      stack: ['Java', 'Spring Boot', 'PostgreSQL', 'Kafka'],
      url: 'https://example.com/outbox-relay',
    },
    {
      name: 'Lag Lantern',
      description: 'A dashboard that converts consumer lag into an estimate of the time to catch up.',
      stack: ['Kafka', 'Micrometer', 'Grafana'],
      url: 'https://example.com/lag-lantern',
    },
    {
      name: 'Plan Diff',
      description: 'A CI check that compares PostgreSQL query plans and reports regressions before a release.',
      stack: ['Java', 'PostgreSQL', 'Testcontainers'],
    },
  ],
  skills: [
    { group: 'Languages and frameworks', items: ['Java', 'Spring Boot', 'Spring Kafka', 'SQL'] },
    { group: 'Messaging', items: ['Apache Kafka', 'Kafka Streams', 'Kafka Connect', 'Schema Registry'] },
    { group: 'Data', items: ['PostgreSQL', 'Query tuning', 'Partitioning', 'Logical replication'] },
    { group: 'Operations', items: ['Kubernetes', 'Terraform', 'OpenTelemetry', 'Grafana'] },
    { group: 'Leadership', items: ['Architecture decisions', 'Mentoring', 'Incident reviews'] },
  ],
  education: [
    { degree: 'MSc in Computer Science', school: 'University of Port Example', period: '2010 - 2012' },
    { degree: 'BSc in Software Engineering', school: 'Example Institute of Technology', period: '2007 - 2010' },
  ],
};
