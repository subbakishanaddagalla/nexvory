import { CourseDefinition, LearningItem, RoadmapPhase, SubjectId } from '../types';

function makeItems(
  courseId: string,
  moduleId: string,
  subject: SubjectId,
  titles: Array<string | { title: string; kind?: LearningItem['kind']; summary?: string; practicalExercise?: string }>
): LearningItem[] {
  return titles.map((entry, idx) => {
    const obj = typeof entry === 'string' ? { title: entry } : entry;
    return {
      id: `${courseId}__${moduleId}__${idx + 1}`,
      title: obj.title,
      kind: obj.kind ?? 'lesson',
      courseId,
      moduleId,
      subject,
      summary: obj.summary,
      practicalExercise: obj.practicalExercise,
    };
  });
}

export const NETWORKING_ROADMAP_COURSE: CourseDefinition = {
  id: 'course-net-roadmap',
  title: '8-Week Networking Roadmap',
  subject: 'networking',
  provider: 'Nexvory Structured Curriculum',
  level: 'Beginner',
  estimatedHours: 56,
  description:
    'An 8-week foundational Computer Networking curriculum covering core concepts, OSI & TCP/IP models, IP addressing, protocols, devices, routing, diagnostics, and Packet Tracer practice.',
  modules: [
    {
      id: 'net-w1',
      title: 'Week 1: Introduction to Computer Networks',
      items: makeItems('course-net-roadmap', 'net-w1', 'networking', [
        'What is a computer network?',
        'Why are networks needed?',
        'LAN, MAN and WAN.',
        'Network topologies.',
        'Types of networks.',
        'Applications of computer networks.',
      ]),
    },
    {
      id: 'net-w2',
      title: 'Week 2: OSI and TCP/IP Models',
      items: makeItems('course-net-roadmap', 'net-w2', 'networking', [
        'OSI model.',
        'Seven OSI layers.',
        'TCP/IP model.',
        'Encapsulation.',
        'Decapsulation.',
        'OSI vs TCP/IP.',
      ]),
    },
    {
      id: 'net-w3',
      title: 'Week 3: IP Addressing and Subnetting',
      items: makeItems('course-net-roadmap', 'net-w3', 'networking', [
        'IPv4 addressing.',
        'IPv4 address classes.',
        'Public and private IP addresses.',
        'Subnet masks.',
        'Basic subnetting.',
        'Introduction to IPv6.',
      ]),
    },
    {
      id: 'net-w4',
      title: 'Week 4: Network Protocols',
      items: makeItems('course-net-roadmap', 'net-w4', 'networking', [
        'MAC addresses.',
        'ARP.',
        'DNS.',
        'DHCP.',
        'ICMP.',
        'TCP.',
        'UDP.',
      ]),
    },
    {
      id: 'net-w5',
      title: 'Week 5: Network Devices',
      items: makeItems('course-net-roadmap', 'net-w5', 'networking', [
        'Routers.',
        'Switches.',
        'Hubs.',
        'Modems.',
        'Wireless access points.',
        'Firewalls.',
      ]),
    },
    {
      id: 'net-w6',
      title: 'Week 6: Routing and Switching',
      items: makeItems('course-net-roadmap', 'net-w6', 'networking', [
        'Routing fundamentals.',
        'Routing tables.',
        'Static routing.',
        'Dynamic routing introduction.',
        'Switching fundamentals.',
        'VLAN introduction.',
      ]),
    },
    {
      id: 'net-w7',
      title: 'Week 7: Network Services and Troubleshooting',
      items: makeItems('course-net-roadmap', 'net-w7', 'networking', [
        'HTTP and HTTPS.',
        'FTP.',
        'SSH.',
        'Ping.',
        'Traceroute.',
        'Network troubleshooting.',
        'Basic network diagnostics.',
      ]),
    },
    {
      id: 'net-w8',
      title: 'Week 8: Practical Networking',
      items: makeItems('course-net-roadmap', 'net-w8', 'networking', [
        { title: 'Cisco Packet Tracer.', kind: 'lab' },
        { title: 'Build a small LAN.', kind: 'lab' },
        { title: 'Configure IP addresses.', kind: 'lab' },
        { title: 'Connect network devices.', kind: 'lab' },
        { title: 'Test network connectivity.', kind: 'lab' },
        { title: 'Complete a networking mini-project.', kind: 'lab' },
      ]),
    },
  ],
};

export const CISCO_NETWORKING_BASICS_COURSE: CourseDefinition = {
  id: 'course-cisco-basics',
  title: 'Cisco Networking Basics',
  subject: 'networking',
  provider: 'Cisco Networking Academy',
  level: 'Beginner',
  estimatedHours: 22,
  isOfficialCourse: true,
  officialUrl: 'https://www.netacad.com/courses/networking-basics',
  description:
    'Official 17-module Cisco Networking Academy course covering network communication principles, Ethernet, IPv4/IPv6 addressing, DHCP, routing, transport protocols, and application services.',
  modules: [
    {
      id: 'cisco-m1',
      title: 'Module 1: Communication in a Connected World',
      items: makeItems('course-cisco-basics', 'cisco-m1', 'networking', [
        'Network Types',
        'Data Transmission',
        'Bandwidth and Throughput',
      ]),
    },
    {
      id: 'cisco-m2',
      title: 'Module 2: Network Components, Types, and Connections',
      items: makeItems('course-cisco-basics', 'cisco-m2', 'networking', [
        'Clients and Servers',
        'Network Components',
        'ISP Connectivity Options',
      ]),
    },
    {
      id: 'cisco-m3',
      title: 'Module 3: Wireless and Mobile Networks',
      items: makeItems('course-cisco-basics', 'cisco-m3', 'networking', [
        'Wireless Networks',
        'Mobile Device Connectivity',
      ]),
    },
    {
      id: 'cisco-m4',
      title: 'Module 4: Build a Home Network',
      items: makeItems('course-cisco-basics', 'cisco-m4', 'networking', [
        'Home Network Basics',
        'Network Technologies in the Home',
        'Wireless Standards',
        { title: 'Set Up a Home Router', kind: 'lab' },
        { title: 'Checkpoint Exam: Build a Small Network', kind: 'checkpoint_exam' },
      ]),
    },
    {
      id: 'cisco-m5',
      title: 'Module 5: Communication Principles',
      items: makeItems('course-cisco-basics', 'cisco-m5', 'networking', [
        'Communication Protocols',
        'Communication Standards',
        'Network Communication Models',
      ]),
    },
    {
      id: 'cisco-m6',
      title: 'Module 6: Network Media',
      items: makeItems('course-cisco-basics', 'cisco-m6', 'networking', ['Network Media Types']),
    },
    {
      id: 'cisco-m7',
      title: 'Module 7: The Access Layer',
      items: makeItems('course-cisco-basics', 'cisco-m7', 'networking', [
        'Encapsulation and the Ethernet Frame',
        'The Access Layer',
        { title: 'Checkpoint Exam: Network Access', kind: 'checkpoint_exam' },
      ]),
    },
    {
      id: 'cisco-m8',
      title: 'Module 8: The Internet Protocol',
      items: makeItems('course-cisco-basics', 'cisco-m8', 'networking', [
        'Purpose of an IPv4 Address',
        'The IPv4 Address Structure',
      ]),
    },
    {
      id: 'cisco-m9',
      title: 'Module 9: IPv4 and Network Segmentation',
      items: makeItems('course-cisco-basics', 'cisco-m9', 'networking', [
        'IPv4 Unicast, Broadcast, and Multicast',
        'Types of IPv4 Addresses',
        'Network Segmentation',
      ]),
    },
    {
      id: 'cisco-m10',
      title: 'Module 10: IPv6 Addressing Formats and Rules',
      items: makeItems('course-cisco-basics', 'cisco-m10', 'networking', [
        'IPv4 Issues',
        'IPv6 Addressing',
      ]),
    },
    {
      id: 'cisco-m11',
      title: 'Module 11: Dynamic Addressing with DHCP',
      items: makeItems('course-cisco-basics', 'cisco-m11', 'networking', [
        'Static and Dynamic Addressing',
        { title: 'DHCPv4 Configuration', kind: 'lab' },
        { title: 'Checkpoint Exam: The Internet Protocol', kind: 'checkpoint_exam' },
      ]),
    },
    {
      id: 'cisco-m12',
      title: 'Module 12: Gateways to Other Networks',
      items: makeItems('course-cisco-basics', 'cisco-m12', 'networking', [
        'Network Boundaries',
        'Network Address Translation',
      ]),
    },
    {
      id: 'cisco-m13',
      title: 'Module 13: The ARP Process',
      items: makeItems('course-cisco-basics', 'cisco-m13', 'networking', [
        'MAC and IP',
        'Broadcast Containment',
      ]),
    },
    {
      id: 'cisco-m14',
      title: 'Module 14: Routing Between Networks',
      items: makeItems('course-cisco-basics', 'cisco-m14', 'networking', [
        'The Need for Routing',
        'The Routing Table',
        { title: 'Create a LAN', kind: 'lab' },
        { title: 'Checkpoint Exam: Communication Between Networks', kind: 'checkpoint_exam' },
      ]),
    },
    {
      id: 'cisco-m15',
      title: 'Module 15: TCP and UDP',
      items: makeItems('course-cisco-basics', 'cisco-m15', 'networking', [
        'TCP and UDP',
        'Port Numbers',
      ]),
    },
    {
      id: 'cisco-m16',
      title: 'Module 16: Application Layer Services',
      items: makeItems('course-cisco-basics', 'cisco-m16', 'networking', [
        'The Client Server Relationship',
        'Network Application Services',
        'Domain Name System',
        'Web Clients and Servers',
        'FTP Clients and Servers',
        'Virtual Terminals',
        'Email and Messaging',
      ]),
    },
    {
      id: 'cisco-m17',
      title: 'Module 17: Network Testing Utilities',
      items: makeItems('course-cisco-basics', 'cisco-m17', 'networking', [
        { title: 'Troubleshooting Commands', kind: 'lab' },
        { title: 'Checkpoint Exam: Protocols for Specific Tasks', kind: 'checkpoint_exam' },
        { title: 'Final Assessment: Cisco Networking Basics', kind: 'final_assessment' },
      ]),
    },
  ],
};

export const LINUX_QUICK_START_COURSE: CourseDefinition = {
  id: 'course-linux-quickstart',
  title: 'Quick Start with Linux',
  subject: 'linux',
  provider: 'LabEx',
  level: 'Beginner',
  isOfficialCourse: true,
  officialUrl: 'https://labex.io/courses/quick-start-with-linux',
  description:
    'Hands-on introductory Linux labs covering environment orientation, user/group inspection, basic file manipulation, permissions, ownership, and account management.',
  modules: [
    {
      id: 'lqs-m1',
      title: 'Core Introductory Labs (10 Labs)',
      items: makeItems('course-linux-quickstart', 'lqs-m1', 'linux', [
        { title: 'Your First Linux Lab', kind: 'lab' },
        { title: 'Display User and Group Information', kind: 'lab' },
        { title: 'Basic Files Operations', kind: 'lab' },
        { title: 'Files and Directories', kind: 'lab' },
        { title: 'File Contents and Comparing', kind: 'lab' },
        { title: 'The Manuscript Mystery', kind: 'lab' },
        { title: 'Permissions of Files', kind: 'lab' },
        { title: 'Change File Ownership', kind: 'lab' },
        { title: 'User Account Management', kind: 'lab' },
        { title: "The Joker's Trick", kind: 'lab' },
      ]),
    },
  ],
};

export const LINUX_JUNIOR_SYSADMIN_COURSE: CourseDefinition = {
  id: 'course-linux-sysadmin',
  title: 'Become a Junior System Administrator',
  subject: 'linux',
  provider: 'LabEx',
  level: 'Beginner',
  isOfficialCourse: true,
  officialUrl: 'https://labex.io/courses/become-a-junior-system-administrator',
  description:
    'Simulate the initial days of tasks a junior engineer might encounter in their role. This hands-on experience covers essential system administration tasks from system navigation to user management.',
  modules: [
    {
      id: 'lsa-w1',
      title: 'Week 1: Linux Foundations and Access',
      items: makeItems('course-linux-sysadmin', 'lsa-w1', 'linux', [
        { title: 'DAY 01: The Lay of the Land', kind: 'lab' },
        { title: 'DAY 02: The Digital Architect', kind: 'lab' },
        { title: 'DAY 03: The Log Investigator', kind: 'lab' },
        { title: 'DAY 04: The Fortress Guardian', kind: 'lab' },
        { title: 'DAY 05: The Keeper of the Keys', kind: 'lab' },
      ]),
    },
    {
      id: 'lsa-w2',
      title: 'Week 2: System Operations and Automation',
      items: makeItems('course-linux-sysadmin', 'lsa-w2', 'linux', [
        { title: 'DAY 06: The Process Overseer', kind: 'lab' },
        { title: 'DAY 07: The Network Navigator', kind: 'lab' },
        { title: 'DAY 08: The Software Steward', kind: 'lab' },
        { title: 'DAY 09: The Backup Sentinel', kind: 'lab' },
        { title: 'DAY 10: The Script Artisan', kind: 'lab' },
      ]),
    },
  ],
};

export const LINUX_COMMANDS_PRACTICE_COURSE: CourseDefinition = {
  id: 'course-linux-commands',
  title: 'Linux Commands Practice Online',
  subject: 'linux',
  provider: 'LabEx',
  level: 'Beginner',
  isOfficialCourse: true,
  officialUrl: 'https://labex.io/courses/linux-commands-practice-online',
  description:
    'Comprehensive 41-lab command-line practice track organized into File System Operations, File Content Operations, File Search, Text Processing, and System Information.',
  modules: [
    {
      id: 'lc-cat1',
      title: 'Category 1: File System Operations',
      items: makeItems('course-linux-commands', 'lc-cat1', 'linux', [
        { title: 'Linux ls Command: Content Listing', kind: 'lab' },
        { title: 'Linux pwd Command: Directory Displaying', kind: 'lab' },
        { title: 'Linux Directory Navigation', kind: 'lab' },
        { title: 'Linux cd Command: Directory Changing', kind: 'lab' },
        { title: 'Linux mkdir Command: Directory Creating', kind: 'lab' },
        { title: 'Setting Up a New Project Structure', kind: 'lab' },
        { title: 'Linux cp Command: File Copying', kind: 'lab' },
        { title: 'Linux mv Command: File Moving and Renaming', kind: 'lab' },
        { title: 'Linux rm Command: File Removing', kind: 'lab' },
        { title: 'Organizing Files and Directories', kind: 'lab' },
      ]),
    },
    {
      id: 'lc-cat2',
      title: 'Category 2: File Content Operations',
      items: makeItems('course-linux-commands', 'lc-cat2', 'linux', [
        { title: 'Linux cat Command: File Concatenating', kind: 'lab' },
        { title: 'Linux more Command: File Scrolling', kind: 'lab' },
        { title: 'Linux less Command: File Paging', kind: 'lab' },
        { title: 'Viewing Log and Configuration Files in Linux', kind: 'lab' },
        { title: 'Linux head Command: File Beginning Display', kind: 'lab' },
        { title: 'Linux tail Command: File End Display', kind: 'lab' },
        { title: 'Linux nl Command: Line Numbering', kind: 'lab' },
        { title: 'Rapid Threat Detection', kind: 'lab' },
      ]),
    },
    {
      id: 'lc-cat3',
      title: 'Category 3: File Search',
      items: makeItems('course-linux-commands', 'lc-cat3', 'linux', [
        { title: 'Linux which Command: Command Locating', kind: 'lab' },
        { title: 'Linux whereis Command: File and Command Finding', kind: 'lab' },
        { title: 'Linux find Command: File Searching', kind: 'lab' },
        { title: 'Discover Critical System Resources', kind: 'lab' },
      ]),
    },
    {
      id: 'lc-cat4',
      title: 'Category 4: Text Processing',
      items: makeItems('course-linux-commands', 'lc-cat4', 'linux', [
        { title: 'Linux grep Command: Pattern Searching', kind: 'lab' },
        { title: 'Needle in the Haystack', kind: 'lab' },
        { title: 'Linux wc Command: Text Counting', kind: 'lab' },
        { title: 'Linux cut Command: Text Cutting', kind: 'lab' },
        { title: 'Linux sort Command: Text Sorting', kind: 'lab' },
        { title: 'Linux uniq Command: Duplicate Filtering', kind: 'lab' },
        { title: 'Linux tr Command: Character Translating', kind: 'lab' },
        { title: 'Linux diff Command: File Comparing', kind: 'lab' },
        { title: 'Linux join Command: File Joining', kind: 'lab' },
        { title: 'Linux xargs Command: Command Building', kind: 'lab' },
        { title: 'Linux awk Command: Text Processing', kind: 'lab' },
        { title: 'Word Count and Sorting', kind: 'lab' },
        { title: 'Processing Employees Data', kind: 'lab' },
      ]),
    },
    {
      id: 'lc-cat5',
      title: 'Category 5: System Information',
      items: makeItems('course-linux-commands', 'lc-cat5', 'linux', [
        { title: 'Linux top Command: Real-time System Monitoring', kind: 'lab' },
        { title: 'Linux free Command: Monitoring System Memory', kind: 'lab' },
        { title: 'Linux df Command: Disk Space Reporting', kind: 'lab' },
        { title: 'Linux du Command: File Space Estimating', kind: 'lab' },
        { title: 'Disk Usage Detective', kind: 'lab' },
        { title: 'Linux time Command: Command Timing', kind: 'lab' },
      ]),
    },
  ],
};

export const LINUX_SHELL_BEGINNERS_COURSE: CourseDefinition = {
  id: 'course-linux-shell',
  title: 'Shell for Beginners',
  subject: 'linux',
  provider: 'LabEx',
  level: 'Beginner',
  isOfficialCourse: true,
  officialUrl: 'https://labex.io/courses/shell-for-beginners',
  description:
    '18 practical Bash scripting labs covering variables, script arguments, arrays, arithmetic, strings, conditionals, loops, functions, signals/traps, and filesystem scripting.',
  modules: [
    {
      id: 'lsb-m1',
      title: 'Bash Scripting Labs (18 Labs)',
      items: makeItems('course-linux-shell', 'lsb-m1', 'linux', [
        { title: 'Hello, Bash!', kind: 'lab' },
        { title: 'Working with Shell Variables', kind: 'lab' },
        { title: "Finding the Pirate's Treasure", kind: 'lab' },
        { title: 'Passing Arguments to the Script', kind: 'lab' },
        { title: 'Shell Arrays', kind: 'lab' },
        { title: 'Interstellar Cargo Manifest', kind: 'lab' },
        { title: 'Arithmetic Operations in Shell', kind: 'lab' },
        { title: 'Basic String Operations', kind: 'lab' },
        { title: 'Conditional Statements in Shell', kind: 'lab' },
        { title: 'Weather Advisory System', kind: 'lab' },
        { title: 'Bash Scripting Loops', kind: 'lab' },
        { title: 'Comparing Arrays in Shell', kind: 'lab' },
        { title: 'Shell Functions', kind: 'lab' },
        { title: 'Four Function Calculator', kind: 'lab' },
        { title: 'Special Variables in Shell', kind: 'lab' },
        { title: 'Bash Trap Command', kind: 'lab' },
        { title: 'File System Operations in Shell', kind: 'lab' },
        { title: 'File System Explorer', kind: 'lab' },
      ]),
    },
  ],
};

export const PYTHON_COURSE: CourseDefinition = {
  id: 'course-python-track',
  title: 'Python Programming & Automation',
  subject: 'python',
  provider: 'Nexvory Structured Curriculum',
  level: 'Beginner',
  estimatedHours: 28,
  officialUrl: 'https://docs.python.org/3/tutorial/',
  description:
    '4-week Python track taking you from installation and fundamentals through data structures, file I/O, modules, and practical system & networking automation scripts.',
  modules: [
    {
      id: 'py-w1',
      title: 'Week 1: Python Fundamentals',
      items: makeItems('course-python-track', 'py-w1', 'python', [
        { title: 'Introduction to Python.', practicalExercise: 'Explore Python REPL and run a script printing system info.' },
        { title: 'Installing Python.', practicalExercise: 'Verify Python 3 and pip installation in your terminal.' },
        { title: 'Variables.', practicalExercise: 'Assign and swap variables representing hostnames and ports.' },
        { title: 'Data types.', practicalExercise: 'Inspect int, float, str, and bool types using type().' },
        { title: 'Operators.', practicalExercise: 'Calculate subnet host counts and bandwidth conversions.' },
        { title: 'Input and output.', practicalExercise: 'Build a CLI prompt collecting IP address and port target.' },
      ]),
    },
    {
      id: 'py-w2',
      title: 'Week 2: Python Programming',
      items: makeItems('course-python-track', 'py-w2', 'python', [
        { title: 'Conditional statements.', practicalExercise: 'Classify TCP ports into well-known, registered, or dynamic.' },
        { title: 'Loops.', practicalExercise: 'Iterate over a list of IP hosts with for and while loops.' },
        { title: 'Functions.', practicalExercise: 'Write a reusable function to validate IPv4 octets.' },
        { title: 'Lists.', practicalExercise: 'Manage an inventory list of network devices.' },
        { title: 'Tuples.', practicalExercise: 'Store immutable (protocol, port) service pairs.' },
        { title: 'Dictionaries.', practicalExercise: 'Map service names to descriptions and default ports.' },
        { title: 'Strings.', practicalExercise: 'Parse and format MAC addresses and log lines.' },
      ]),
    },
    {
      id: 'py-w3',
      title: 'Week 3: File Handling and Modules',
      items: makeItems('course-python-track', 'py-w3', 'python', [
        { title: 'File handling.', practicalExercise: 'Open and inspect sample configuration files safely with with.' },
        { title: 'Reading and writing files.', practicalExercise: 'Filter error lines from a log file into a report.' },
        { title: 'Exception handling.', practicalExercise: 'Handle FileNotFoundError and ValueError cleanly.' },
        { title: 'Modules.', practicalExercise: 'Split helper utilities into an importable module.' },
        { title: 'Packages.', practicalExercise: 'Organize automation utilities using __init__.py.' },
        { title: 'External libraries.', practicalExercise: 'Use a virtual environment and install a package via pip.' },
      ]),
    },
    {
      id: 'py-w4',
      title: 'Week 4: Python Automation',
      items: makeItems('course-python-track', 'py-w4', 'python', [
        { title: 'Python scripting.', kind: 'exercise', practicalExercise: 'Accept CLI arguments with sys.argv or argparse.' },
        { title: 'File automation.', kind: 'exercise', practicalExercise: 'Sort and archive files by extension using pathlib and shutil.' },
        { title: 'Basic system automation.', kind: 'exercise', practicalExercise: 'Check disk usage and active processes using subprocess/os.' },
        { title: 'Networking-related Python scripts.', kind: 'exercise', practicalExercise: 'Resolve hostnames and test socket reachability on localhost.' },
      ]),
    },
  ],
};

export const CYBERSECURITY_COURSE: CourseDefinition = {
  id: 'course-cybersecurity-track',
  title: 'Cybersecurity Foundations & Practice',
  subject: 'cybersecurity',
  provider: 'Nexvory Structured Curriculum',
  level: 'Beginner',
  estimatedHours: 56,
  description:
    '8-week beginner cybersecurity curriculum covering security principles, threat landscapes, cryptography, network defense, ethical hacking methodology, vulnerability management, web security, and authorized practice labs. Always use authorized practice environments only.',
  modules: [
    {
      id: 'sec-w1',
      title: 'Week 1: Introduction to Cybersecurity',
      items: makeItems('course-cybersecurity-track', 'sec-w1', 'cybersecurity', [
        'What is cybersecurity?',
        'CIA triad.',
        'Security principles.',
        'Threats and vulnerabilities.',
      ]),
    },
    {
      id: 'sec-w2',
      title: 'Week 2: Types of Cyberattacks',
      items: makeItems('course-cybersecurity-track', 'sec-w2', 'cybersecurity', [
        'Malware.',
        'Phishing.',
        'Ransomware.',
        'Denial of Service.',
        'Man-in-the-Middle attacks.',
        'Social engineering.',
      ]),
    },
    {
      id: 'sec-w3',
      title: 'Week 3: Cryptography',
      items: makeItems('course-cybersecurity-track', 'sec-w3', 'cybersecurity', [
        'Encryption and decryption.',
        'Symmetric encryption.',
        'Asymmetric encryption.',
        'Hashing.',
        'Digital signatures.',
      ]),
    },
    {
      id: 'sec-w4',
      title: 'Week 4: Network Security',
      items: makeItems('course-cybersecurity-track', 'sec-w4', 'cybersecurity', [
        'Firewalls.',
        'VPN.',
        'IDS and IPS.',
        'Network monitoring.',
        'Secure network configuration.',
      ]),
    },
    {
      id: 'sec-w5',
      title: 'Week 5: Ethical Hacking Fundamentals',
      items: makeItems('course-cybersecurity-track', 'sec-w5', 'cybersecurity', [
        'Introduction to ethical hacking.',
        'Reconnaissance.',
        'Scanning.',
        'Enumeration.',
        'Security testing methodology.',
      ]),
    },
    {
      id: 'sec-w6',
      title: 'Week 6: Vulnerability Assessment',
      items: makeItems('course-cybersecurity-track', 'sec-w6', 'cybersecurity', [
        'Vulnerability identification.',
        'Vulnerability scanning.',
        'Risk assessment.',
        'Security reporting.',
        'Remediation.',
      ]),
    },
    {
      id: 'sec-w7',
      title: 'Week 7: Web Application Security',
      items: makeItems('course-cybersecurity-track', 'sec-w7', 'cybersecurity', [
        'HTTP and HTTPS security.',
        'OWASP Top 10 introduction.',
        'SQL injection.',
        'Cross-site scripting.',
        'Authentication security.',
      ]),
    },
    {
      id: 'sec-w8',
      title: 'Week 8: Practical Security Labs',
      items: makeItems('course-cybersecurity-track', 'sec-w8', 'cybersecurity', [
        { title: 'Linux security exercises.', kind: 'lab', practicalExercise: 'Audit local file permissions and user accounts in an authorized sandbox.' },
        { title: 'Basic network security labs.', kind: 'lab', practicalExercise: 'Inspect local firewall rules and open ports on a test VM.' },
        { title: 'Log analysis.', kind: 'lab', practicalExercise: 'Analyze sample auth logs for failed login patterns.' },
        { title: 'Vulnerability assessment practice.', kind: 'lab', practicalExercise: 'Document findings and remediation steps in a sample report.' },
        { title: 'Beginner security project.', kind: 'lab', practicalExercise: 'Complete a defensive monitoring checklist in an authorized environment.' },
      ]),
    },
  ],
};

export const CLOUD_COURSE: CourseDefinition = {
  id: 'course-cloud-track',
  title: 'Cloud Computing Engineering Track',
  subject: 'cloud',
  provider: 'Nexvory Structured Curriculum',
  level: 'Beginner',
  estimatedHours: 56,
  description:
    '8-week beginner Cloud Computing roadmap covering cloud fundamentals, service models, AWS basics, storage, VPC networking, virtual machines, cloud security, and application deployment.',
  modules: [
    {
      id: 'cld-w1',
      title: 'Week 1: Introduction to Cloud Computing',
      items: makeItems('course-cloud-track', 'cld-w1', 'cloud', [
        'What is cloud computing?',
        'Cloud architecture.',
        'Deployment models.',
        'Cloud service providers.',
      ]),
    },
    {
      id: 'cld-w2',
      title: 'Week 2: Cloud Service Models',
      items: makeItems('course-cloud-track', 'cld-w2', 'cloud', [
        'IaaS.',
        'PaaS.',
        'SaaS.',
        'Public cloud.',
        'Private cloud.',
        'Hybrid cloud.',
      ]),
    },
    {
      id: 'cld-w3',
      title: 'Week 3: AWS Fundamentals',
      items: makeItems('course-cloud-track', 'cld-w3', 'cloud', [
        'AWS introduction.',
        'AWS global infrastructure.',
        'EC2.',
        'IAM.',
        'AWS management console.',
      ]),
    },
    {
      id: 'cld-w4',
      title: 'Week 4: Cloud Storage and Databases',
      items: makeItems('course-cloud-track', 'cld-w4', 'cloud', [
        'Object storage.',
        'Block storage.',
        'File storage.',
        'Cloud databases.',
        'Backup and recovery.',
      ]),
    },
    {
      id: 'cld-w5',
      title: 'Week 5: Cloud Networking',
      items: makeItems('course-cloud-track', 'cld-w5', 'cloud', [
        'Virtual Private Cloud.',
        'Subnets.',
        'Route tables.',
        'Security groups.',
        'Internet gateways.',
      ]),
    },
    {
      id: 'cld-w6',
      title: 'Week 6: Virtual Machines and Servers',
      items: makeItems('course-cloud-track', 'cld-w6', 'cloud', [
        'Virtualization.',
        'Virtual machines.',
        'Cloud server deployment.',
        'Linux server management.',
      ]),
    },
    {
      id: 'cld-w7',
      title: 'Week 7: Cloud Security',
      items: makeItems('course-cloud-track', 'cld-w7', 'cloud', [
        'IAM policies.',
        'Access management.',
        'Encryption.',
        'Network security.',
        'Cloud monitoring.',
      ]),
    },
    {
      id: 'cld-w8',
      title: 'Week 8: Cloud Deployment',
      items: makeItems('course-cloud-track', 'cld-w8', 'cloud', [
        { title: 'Deploy a simple application.', kind: 'lab' },
        { title: 'Configure cloud resources.', kind: 'lab' },
        { title: 'Monitor application performance.', kind: 'lab' },
        { title: 'Basic cloud troubleshooting.', kind: 'lab' },
      ]),
    },
  ],
};

export const PROJECTS_ROADMAP_COURSE: CourseDefinition = {
  id: 'course-projects-roadmap',
  title: 'Capstone Projects & Portfolio Track',
  subject: 'projects',
  provider: 'Nexvory Structured Curriculum',
  level: 'Beginner',
  estimatedHours: 28,
  description:
    '4-week capstone phase focused on building real networking, cybersecurity, and cloud projects, documenting repositories on GitHub, and preparing for engineering internships.',
  modules: [
    {
      id: 'prj-w1',
      title: 'Week 1: Networking Project',
      items: makeItems('course-projects-roadmap', 'prj-w1', 'projects', [
        { title: 'Build a practical networking project using Cisco Packet Tracer.', kind: 'lab' },
      ]),
    },
    {
      id: 'prj-w2',
      title: 'Week 2: Cybersecurity Project',
      items: makeItems('course-projects-roadmap', 'prj-w2', 'projects', [
        {
          title: 'Build a beginner-level security monitoring or vulnerability assessment project in an authorized environment.',
          kind: 'lab',
        },
      ]),
    },
    {
      id: 'prj-w3',
      title: 'Week 3: Cloud Project',
      items: makeItems('course-projects-roadmap', 'prj-w3', 'projects', [
        { title: 'Deploy a simple application or website on a cloud platform.', kind: 'lab' },
      ]),
    },
    {
      id: 'prj-w4',
      title: 'Week 4: Final Portfolio',
      items: makeItems('course-projects-roadmap', 'prj-w4', 'projects', [
        'Organize GitHub repositories.',
        'Document projects.',
        'Create technical project descriptions.',
        'Prepare a technical resume.',
        'Track completed skills.',
        'Prepare for internships.',
      ]),
    },
  ],
};

export const ALL_COURSES: CourseDefinition[] = [
  NETWORKING_ROADMAP_COURSE,
  CISCO_NETWORKING_BASICS_COURSE,
  LINUX_QUICK_START_COURSE,
  LINUX_JUNIOR_SYSADMIN_COURSE,
  LINUX_COMMANDS_PRACTICE_COURSE,
  LINUX_SHELL_BEGINNERS_COURSE,
  PYTHON_COURSE,
  CYBERSECURITY_COURSE,
  CLOUD_COURSE,
  PROJECTS_ROADMAP_COURSE,
];

export const LINUX_COURSES: CourseDefinition[] = [
  LINUX_QUICK_START_COURSE,
  LINUX_JUNIOR_SYSADMIN_COURSE,
  LINUX_COMMANDS_PRACTICE_COURSE,
  LINUX_SHELL_BEGINNERS_COURSE,
];

export const ROADMAP_PHASES: RoadmapPhase[] = [
  {
    id: 'phase-1',
    phaseNumber: 1,
    title: 'Computer Networking',
    weeksLabel: 'Weeks 1–8',
    weekStart: 1,
    weekEnd: 8,
    subjects: ['networking'],
    description:
      'Master network fundamentals, OSI/TCP-IP models, IP addressing and subnetting, protocols, hardware devices, routing, and Packet Tracer labs alongside Cisco Networking Basics.',
    courseIds: ['course-net-roadmap', 'course-cisco-basics'],
  },
  {
    id: 'phase-2',
    phaseNumber: 2,
    title: 'Linux and Python',
    weeksLabel: 'Weeks 9–12',
    weekStart: 9,
    weekEnd: 12,
    subjects: ['linux', 'python'],
    description:
      'Complete 79 selected LabEx Linux practical labs across four courses and build Python scripting & automation foundations over four structured weeks.',
    courseIds: [
      'course-linux-quickstart',
      'course-linux-sysadmin',
      'course-linux-commands',
      'course-linux-shell',
      'course-python-track',
    ],
  },
  {
    id: 'phase-3',
    phaseNumber: 3,
    title: 'Cybersecurity',
    weeksLabel: 'Weeks 13–20',
    weekStart: 13,
    weekEnd: 20,
    subjects: ['cybersecurity'],
    description:
      'Learn security principles, attack vectors, cryptography, network defense, ethical hacking methodology, vulnerability assessment, web security, and authorized practice labs.',
    courseIds: ['course-cybersecurity-track'],
  },
  {
    id: 'phase-4',
    phaseNumber: 4,
    title: 'Cloud Computing',
    weeksLabel: 'Weeks 21–28',
    weekStart: 21,
    weekEnd: 28,
    subjects: ['cloud'],
    description:
      'Understand cloud architecture, IaaS/PaaS/SaaS models, AWS fundamentals, storage & databases, VPC networking, Linux cloud servers, cloud security, and application deployment.',
    courseIds: ['course-cloud-track'],
  },
  {
    id: 'phase-5',
    phaseNumber: 5,
    title: 'Projects & Career Portfolio',
    weeksLabel: 'Weeks 29–32',
    weekStart: 29,
    weekEnd: 32,
    subjects: ['projects'],
    description:
      'Execute practical capstone projects in Networking, Cybersecurity, and Cloud, organize GitHub repositories, write technical documentation, and prepare for internships.',
    courseIds: ['course-projects-roadmap'],
  },
];

export const SUBJECT_META: Record<
  SubjectId,
  { label: string; shortLabel: string; accentClass: string; barClass: string }
> = {
  networking: {
    label: 'Computer Networking',
    shortLabel: 'Networking',
    accentClass: 'text-blue-500 dark:text-blue-400',
    barClass: 'bg-blue-500',
  },
  linux: {
    label: 'Linux',
    shortLabel: 'Linux',
    accentClass: 'text-violet-500 dark:text-violet-400',
    barClass: 'bg-violet-500',
  },
  python: {
    label: 'Python',
    shortLabel: 'Python',
    accentClass: 'text-indigo-500 dark:text-indigo-400',
    barClass: 'bg-indigo-500',
  },
  cybersecurity: {
    label: 'Cybersecurity',
    shortLabel: 'Cybersecurity',
    accentClass: 'text-purple-500 dark:text-purple-400',
    barClass: 'bg-purple-500',
  },
  cloud: {
    label: 'Cloud Computing',
    shortLabel: 'Cloud',
    accentClass: 'text-sky-500 dark:text-sky-400',
    barClass: 'bg-sky-500',
  },
  projects: {
    label: 'Projects & Portfolio',
    shortLabel: 'Projects',
    accentClass: 'text-emerald-500 dark:text-emerald-400',
    barClass: 'bg-emerald-500',
  },
};
