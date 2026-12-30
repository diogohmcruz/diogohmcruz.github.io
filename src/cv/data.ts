import type { CV } from './schema';

// Invented content: every company, school, certificate and link here is fictional.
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
      icon: 'crate',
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
      icon: 'fish',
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
      icon: 'cross',
      highlights: [
        'Delivered Spring services for appointment scheduling across 120 clinics.',
        'Added contract tests and continuous delivery, which moved releases from monthly to daily.',
      ],
    },
    {
      role: 'Software Engineer',
      company: 'Tidewater Pixel Studio',
      period: '2012 - 2015',
      icon: 'screen',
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
    {
      group: 'Backend and data',
      items: [
        { name: 'Java', icon: 'openjdk', area: 'Languages and frameworks', years: 13, note: 'The main language of my services, from Java 7 to the current release.' },
        { name: 'Kotlin', icon: 'kotlin', area: 'Languages and frameworks', years: 5, note: 'New services and test code.' },
        { name: 'Spring', icon: 'spring', area: 'Languages and frameworks', years: 12, note: 'Dependency injection, transactions, and Spring for Apache Kafka.' },
        { name: 'Spring Boot', icon: 'springboot', area: 'Languages and frameworks', years: 9, note: 'Services with health checks, metrics and safe shutdown.' },
        { name: 'Spring Security', icon: 'springsecurity', area: 'Languages and frameworks', years: 7, note: 'OAuth 2.0 and service-to-service access.' },
        { name: 'Hibernate', icon: 'hibernate', area: 'Languages and frameworks', years: 10, note: 'Mapping, and plain SQL where it is clearer.' },
        { name: 'Apache Kafka', icon: 'apachekafka', area: 'Messaging', years: 8, note: 'Event backbones with Kafka Streams, Kafka Connect and Schema Registry.' },
        { name: 'Apache Avro', icon: 'apacheavro', area: 'Messaging', years: 6, note: 'Event contracts that can change without a break.' },
        { name: 'PostgreSQL', icon: 'postgresql', area: 'Data', years: 12, note: 'Query tuning, partitioning and logical replication.' },
        { name: 'Flyway', icon: 'flyway', area: 'Data', years: 8, note: 'Schema changes without planned downtime.' },
        { name: 'Redis', icon: 'redis', area: 'Data', years: 6, note: 'Caches, rate limits and short locks.' },
        { name: 'OpenAPI', icon: 'openapiinitiative', area: 'Languages and frameworks', years: 7, note: 'Contracts first, with generated clients.' },
      ],
    },
    {
      group: 'Platform and practice',
      items: [
        { name: 'Kubernetes', icon: 'kubernetes', area: 'Operations', years: 7, note: 'Deployments, autoscaling and disruption budgets.' },
        { name: 'Docker', icon: 'docker', area: 'Operations', years: 9, note: 'Small images and repeatable builds.' },
        { name: 'Helm', icon: 'helm', area: 'Operations', years: 5, note: 'One chart for a family of services.' },
        { name: 'Terraform', icon: 'terraform', area: 'Operations', years: 6, note: 'Topics, databases and dashboards as code.' },
        { name: 'Prometheus', icon: 'prometheus', area: 'Operations', years: 7, note: 'Service level objectives and alerts that need an action.' },
        { name: 'Grafana', icon: 'grafana', area: 'Operations', years: 7, note: 'Dashboards that people trust.' },
        { name: 'OpenTelemetry', icon: 'opentelemetry', area: 'Operations', years: 4, note: 'Traces that cross Kafka topics.' },
        { name: 'GitHub Actions', icon: 'githubactions', area: 'Delivery', years: 5, note: 'Pipelines from commit to production.' },
        { name: 'Gradle', icon: 'gradle', area: 'Delivery', years: 9, note: 'Shared build logic for many modules.' },
        { name: 'JUnit 5', icon: 'junit5', area: 'Delivery', years: 8, note: 'Fast unit tests, and contract tests between services.' },
        { name: 'Architecture decisions', icon: 'signpost', area: 'Leadership', years: 7, note: 'Short records that explain why.' },
        { name: 'Mentoring', icon: 'people', area: 'Leadership', years: 8, note: 'Six senior engineers at this moment.' },
        { name: 'Incident reviews', icon: 'siren', area: 'Leadership', years: 8, note: 'Reviews without blame, with actions that get done.' },
      ],
    },
  ],
  education: [
    {
      kind: 'Degree',
      title: 'MSc in Computer Science',
      school: 'University of Port Example',
      period: '2010 - 2012',
      note: 'Thesis on the order of events in distributed logs.',
    },
    {
      kind: 'Degree',
      title: 'BSc in Software Engineering',
      school: 'Example Institute of Technology',
      period: '2007 - 2010',
      note: 'Final project: a booking system for a small ferry company.',
    },
    {
      kind: 'Certificate',
      title: 'Certified Event Streaming Developer',
      school: 'Example Streaming Board',
      period: '2021',
      note: 'Exam on producers, consumers, stream processing and operations.',
    },
    {
      kind: 'Certificate',
      title: 'Certified Container Platform Administrator',
      school: 'Example Cloud Council',
      period: '2020',
      note: 'Practical exam on clusters, networks and recovery.',
    },
    {
      kind: 'Certificate',
      title: 'Advanced Relational Databases',
      school: 'Example Data Guild',
      period: '2017',
      note: 'Exam on indexes, query plans and replication.',
    },
    {
      kind: 'Course',
      title: 'Leading Technical Teams',
      school: 'Harbour Example School',
      period: '2019',
      note: 'Five days on feedback, delegation and difficult decisions.',
    },
    {
      kind: 'Course',
      title: 'Domain-Driven Design in Practice',
      school: 'Example Craft Workshops',
      period: '2016',
      note: 'Three days of modelling with real cases.',
    },
  ],
};
