import type { LessonDiagramKind } from "@/content/lessons/lesson-types";

export interface KnowledgeCheckData {
  id: string;
  question: string;
  options: readonly string[];
  correctIndex: number;
  feedback: readonly string[];
}

export interface FinalAssessmentQuestionData {
  id: string;
  prompt: string;
  options: readonly string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonSectionData {
  id: string;
  number: string;
  eyebrow: string;
  title: string;
  simple: string;
  technical: string;
  analogy: string;
  practical: string;
  technicalPoints?: readonly string[];
  diagram?: {
    kind: LessonDiagramKind;
    label: string;
    caption: string;
  };
  check: KnowledgeCheckData;
}

export interface LessonData {
  conceptKey: string;
  locale: "en";
  contentVersion: string;
  slug: string;
  title: string;
  eyebrow: string;
  description: string;
  estimatedMinutes: number;
  prerequisites: readonly string[];
  objectives: readonly string[];
  nextStep: {
    readonly title: string;
    readonly description: string;
    readonly href: string;
  };
  finalAssessment: readonly FinalAssessmentQuestionData[];
  sections: readonly LessonSectionData[];
}

export const communicationLesson: LessonData = {
  conceptKey: "lan.two-pcs-through-ethernet-switch",
  locale: "en",
  contentVersion: "1.0.0",
  slug: "how-do-two-computers-communicate",
  title: "How Do Two Computers Communicate on the Same Network?",
  eyebrow: "Lesson 01 · LAN fundamentals",
  description:
    "Follow one message from PC A to PC B. You will see how Ethernet, MAC addresses, a switch, ARP, IPv4, and ICMP fit together on one local network.",
  estimatedMinutes: 30,
  prerequisites: [
    "A basic idea that computers exchange data over a network.",
    "No prior knowledge of MAC addresses, ARP, or ICMP is required.",
  ],
  objectives: [
    "Describe what a local area network is and identify the job of each device.",
    "Explain how Ethernet frames use source and destination MAC addresses.",
    "Predict how a switch learns MAC addresses and forwards frames.",
    "Explain when ARP resolves a local IPv4 destination before a ping, and how a later ping can reuse cached information.",
    "Use a simple layer-by-layer checklist when a ping does not work.",
  ],
  nextStep: {
    title: "Repair a real IPv4 fault",
    description:
      "Use the evidence from the lesson in a guided two-PC troubleshooting lab. Fix the configuration, verify the ping, and practise the same investigation again after reset.",
    href: "/labs/two-pc-switch-troubleshooting/",
  },
  finalAssessment: [
    {
      id: "switch-address",
      prompt: "Which address does the switch use for its normal Ethernet forwarding lookup?",
      options: ["Destination MAC", "Destination website name", "Subnet mask only"],
      correctIndex: 0,
      explanation:
        "A switch learns source MAC addresses on ingress and uses the destination MAC to choose an egress port.",
    },
    {
      id: "arp-purpose",
      prompt: "Why does PC A send ARP before the first local ping when its cache is empty?",
      options: [
        "To discover PC B's local MAC address from its IPv4 address",
        "To ask a router to choose an Internet route",
        "To open a TCP connection before ICMP",
      ],
      correctIndex: 0,
      explanation:
        "ARP resolves a local IPv4 address to a MAC address so the IPv4 packet can be carried in an Ethernet frame.",
    },
    {
      id: "fault-reason",
      prompt: "Why does PC B's 192.168.20.20/24 address fail against PC A's 192.168.10.10/24 here?",
      options: [
        "They appear on different IPv4 networks and this topology has no gateway",
        "The switch needs a DNS server before it can learn a MAC",
        "ICMP requires a TCP handshake first",
      ],
      correctIndex: 0,
      explanation:
        "With /24 masks, the addresses are in different networks. The fixed two-PC topology has no router or gateway for that remote decision.",
    },
  ],
  sections: [
    {
      id: "lan",
      number: "01",
      eyebrow: "Start with the place",
      title: "What is a LAN?",
      simple:
        "A local area network, or LAN, is a group of nearby devices that can communicate with one another. A home Wi-Fi network, a classroom network, and a small office network are all examples. In this lesson, our LAN is small: two PCs and one Ethernet switch.",
      technical:
        "A LAN is a local network where devices share a link-layer communication environment. In the Ethernet LAN we are studying, devices exchange Ethernet frames inside the same local broadcast domain. The LAN itself does not mean the Internet; it describes the local connection and the rules used on it.",
      analogy:
        "Imagine a classroom with two desks and a shared hallway. The hallway lets people in the room pass notes to one another, but it does not automatically connect the classroom to every building in the city. That shared hallway is the local part of the network.",
      practical:
        "Draw a small box around the devices that should communicate locally. Put PC A, the switch, and PC B inside the box. The box is the LAN for this lesson. Later, a router can connect that LAN to other networks, but there is no router in our first example.",
      diagram: {
        kind: "lan",
        label: "A small local area network",
        caption:
          "The switch connects both PCs inside one local Ethernet network. This visual is a static explanation, not a live simulator.",
      },
      check: {
        id: "lan-definition",
        question: "Which statement best describes the LAN in this lesson?",
        options: [
          "Two nearby PCs connected through one Ethernet switch",
          "Every network in the world connected to the Internet",
          "A program that assigns IP addresses to computers",
        ],
        correctIndex: 0,
        feedback: [
          "This is the local Ethernet network in the example: PC A, the switch, and PC B share one local communication area.",
          "That describes a much larger collection of networks. A LAN is local; it does not mean every network connected to the Internet.",
          "That is closer to an address-assignment service such as DHCP. A LAN is the network itself, not a program.",
        ],
      },
    },
    {
      id: "devices",
      number: "02",
      eyebrow: "Meet the network",
      title: "PC A, the Ethernet switch, and PC B",
      simple:
        "Each PC has an Ethernet interface: the part that sends and receives Ethernet signals and frames. The switch gives the PCs a place to connect. PC A and PC B do not plug directly into each other; each one connects to a switch port.",
      technical:
        "A PC's Ethernet interface is a Layer 2 interface with a MAC address. The switch has multiple Ethernet ports and makes forwarding decisions using Ethernet frame addresses. A basic switch forwards frames; it does not need to inspect an IP route to send a frame between two ports on the same LAN.",
      analogy:
        "Think of the switch as a receptionist with several doors. PC A and PC B each have a door to the receptionist. The receptionist can send a note through the correct door once it has learned which room is behind each door.",
      practical:
        "Look at the two links in the diagram. PC A has one path to the switch, and PC B has another. If either link is disconnected, a frame cannot physically reach the other PC through this topology, even if the IP settings look perfect.",
      technicalPoints: [
        "PC A and PC B are endpoints; they originate and receive data.",
        "An Ethernet interface connects an endpoint to the local link.",
        "The switch joins the Ethernet links and forwards frames between ports.",
      ],
      diagram: {
        kind: "devices",
        label: "The three important devices",
        caption:
          "The first topology has two endpoints and one Layer 2 forwarding device. Nothing in this diagram is a router or a live network connection.",
      },
      check: {
        id: "device-roles",
        question: "What is the switch's main job in this first topology?",
        options: [
          "Choose an Internet route using destination IP addresses",
          "Forward Ethernet frames between its ports",
          "Translate a hostname into an IP address",
        ],
        correctIndex: 1,
        feedback: [
          "That is a router's kind of decision. This switch stays at the Ethernet layer and does not choose an Internet route from a destination IP.",
          "This is the switch's role here: it forwards Ethernet frames between its ports on the local network.",
          "Hostname-to-IP translation is DNS's job. The switch forwards frames and does not resolve website names.",
        ],
      },
    },
    {
      id: "mac-address",
      number: "03",
      eyebrow: "Identify the interface",
      title: "What is a MAC address?",
      simple:
        "A MAC address is an address used by an Ethernet interface on the local network. It helps a switch identify which interface should receive an Ethernet frame. In a simple analogy, it is like a room number inside one building.",
      technical:
        "An Ethernet frame carries a source MAC address and a destination MAC address. A MAC address is commonly written as six hexadecimal octets, such as `02:00:00:00:00:0A`. MAC addressing belongs to the link layer. It helps deliver a frame on the local Ethernet link; it is not a replacement for an IPv4 address.",
      analogy:
        "An IP address is useful for describing where a destination is in a network plan. A MAC address is more like the name on the local mailbox that the next delivery point can recognize. The switch uses the local mailbox label to choose a port.",
      practical:
        "For a classroom example, give PC A the illustrative MAC `02:00:00:00:00:0A` and PC B the illustrative MAC `02:00:00:00:00:0B`. These values are teaching examples, not hardware addresses from a real computer. Ask: which one should appear as the destination when PC A sends directly to PC B?",
      technicalPoints: [
        "Source MAC: the interface that sent the frame.",
        "Destination MAC: the interface intended to receive the frame on the local link.",
        "A switch learns from the source MAC of frames that enter its ports.",
      ],
      diagram: {
        kind: "mac",
        label: "MAC addresses travel in the Ethernet frame",
        caption:
          "This example frame travels PC A → switch → PC B. The source and destination MAC labels belong to the frame; they are not the same fields as IPv4 addresses.",
      },
      check: {
        id: "mac-purpose",
        question: "Which address does a switch use for its normal Ethernet forwarding decision?",
        options: [
          "The destination MAC address",
          "The screen resolution",
          "The destination website name",
        ],
        correctIndex: 0,
        feedback: [
          "This is the address a switch looks up to decide where to forward an Ethernet frame. It learns the source MAC from the frame's arrival port.",
          "Screen resolution describes a display, not a network destination. Ethernet forwarding uses MAC addresses.",
          "A website name is handled by name-resolution systems such as DNS. A switch uses the Ethernet destination MAC.",
        ],
      },
    },
    {
      id: "communication-start",
      number: "04",
      eyebrow: "Follow the decision",
      title: "PC A communicating with PC B",
      simple:
        "PC A starts with a destination it wants to reach. Before it can put an IPv4 packet inside an Ethernet frame, it needs a usable local Ethernet address for the destination. If that MAC address is already in PC A's ARP cache, it can use the cached information; otherwise, the first communication takes a few extra steps instead of jumping straight to a ping reply.",
      technical:
        "Suppose PC A is `192.168.10.10/24` and PC B is `192.168.10.20/24`. PC A uses its subnet mask to decide that PC B is local. For a local destination, PC A needs PC B's MAC address as the Ethernet destination. If that mapping is not already in PC A's ARP cache, PC A begins address resolution before sending the IPv4 payload. If the mapping is cached and still usable, a later packet can use it without a new ARP request.",
      analogy:
        "You know a classmate's desk number, but the building's delivery system needs to know which person is sitting at that desk today. You ask the room, learn the person's name, and then deliver the note to that person. The IP address is the desk information; ARP helps discover the local delivery label.",
      practical:
        "Before looking at the next diagram, predict the first destination MAC on the wire when PC A's cache is empty. PC A does not yet know PC B's MAC, so the ARP request uses the Ethernet broadcast address `ff:ff:ff:ff:ff:ff`. Both switch ports are eligible to see that broadcast, except the port where it entered. If PC A already has a valid cached mapping, it can send the next IPv4 packet without generating this request again.",
      technicalPoints: [
        "The subnet mask helps PC A decide whether the destination is local.",
        "A local IPv4 destination needs a destination MAC before Ethernet can deliver the frame.",
        "ARP is needed only when the required IPv4-to-MAC mapping is not already available in the ARP cache.",
      ],
      diagram: {
        kind: "communication",
        label: "From an IPv4 intention to a local Ethernet frame",
        caption:
          "This is a decision flow rather than a cable map: PC A first decides that PC B is local, then uses a cached MAC or resolves it with ARP before sending the IPv4 message over Ethernet.",
      },
      check: {
        id: "first-frame",
        question:
          "Before PC A knows PC B's MAC address, what destination does the ARP request use?",
        options: [
          "PC B's MAC address, even though it is unknown",
          "The Ethernet broadcast address",
          "The switch's management IP address",
        ],
        correctIndex: 1,
        feedback: [
          "PC A cannot put an address it does not know into the destination field. It first asks the local LAN by using the Ethernet broadcast address.",
          "This is the right starting destination: the broadcast lets the device that owns the target IPv4 address hear the ARP request.",
          "A switch management IP is not the destination PC's link-layer address and is unrelated to this ARP request.",
        ],
      },
    },
    {
      id: "switch-learning",
      number: "05",
      eyebrow: "Watch the switch learn",
      title: "Switch MAC learning",
      simple:
        "The switch learns by paying attention to the source MAC on frames that arrive. If a frame from PC A enters port 1, the switch records that PC A's MAC can be reached through port 1. It does not need an administrator to type that table for this basic behavior.",
      technical:
        "A learning switch maintains a forwarding database that maps a learned source MAC address to an ingress port, usually within a VLAN context. In this MVP topology there is one local Ethernet domain and no VLAN configuration. If the destination MAC is unknown, the switch floods the frame out eligible ports. Once it knows the destination port, it forwards a known unicast there.",
      analogy:
        "The receptionist writes down where each visitor came from. If a note arrives from room A through door 1, the receptionist learns that room A is behind door 1. A note for an unknown room is shown to the other doors; a note for a known room uses one door.",
      practical:
        "Imagine the switch table is empty. PC A's first ARP request enters port 1, so the switch learns PC A's MAC on port 1 and floods the broadcast to PC B's port. When PC B replies, the switch learns PC B's MAC on port 2. The next known unicast can use one destination port.",
      technicalPoints: [
        "Learning uses the source MAC and ingress port.",
        "Broadcasts and unknown unicasts are flooded within the local switch domain.",
        "A known unicast is forwarded toward the learned destination port.",
      ],
      diagram: {
        kind: "learning",
        label: "The switch builds a MAC table",
        caption:
          "This snapshot shows the switch learning PC A on port 1 and forwarding toward a known PC B entry. An unknown destination would be flooded instead. It is a static teaching diagram, not a live table that changes while you click.",
      },
      check: {
        id: "switch-learning",
        question: "When a frame from PC A enters switch port 1, what does the switch learn?",
        options: [
          "PC A's source MAC is reachable through port 1",
          "PC A is the default gateway",
          "Every possible IP route in the Internet",
        ],
        correctIndex: 0,
        feedback: [
          "The switch records a source-MAC-to-ingress-port association: PC A's MAC is reachable through port 1.",
          "A default gateway is an IPv4 next-hop setting on a host, not something this Ethernet learning event teaches the switch.",
          "A switch's MAC table is not an Internet routing table, and this frame cannot teach every possible IP route.",
        ],
      },
    },
    {
      id: "arp",
      number: "06",
      eyebrow: "Resolve the local destination",
      title: "ARP and why it is needed",
      simple:
        "ARP stands for Address Resolution Protocol. When a computer knows a local IPv4 address but does not already have its MAC address in the ARP cache, ARP helps discover the matching Ethernet interface. PC A asks the local network, and PC B answers if the address belongs to it. Once PC A remembers the mapping, another ping may not need a new ARP exchange.",
      technical:
        "For IPv4 on Ethernet, ARP maps a local protocol address to a link-layer address when that mapping is not already available in the ARP cache. PC A sends an ARP request in an Ethernet broadcast: it asks who has `192.168.10.20` and identifies the sender as `192.168.10.10`. PC B replies with its MAC address, and PC A can cache the mapping for later IPv4 packets. A later ping can reuse that cached entry and therefore may not generate another ARP request. ARP is local-link behavior; a remote destination would normally require resolving a gateway instead, and this lesson has no router.",
      analogy:
        "You can know a person's apartment number but not their name. You call out the apartment number in the building, and the resident answers with their name. You remember that answer for a while so you do not have to ask every time.",
      practical:
        "Read the ARP exchange as two short questions. Request: ‘Who has `192.168.10.20`? Tell `192.168.10.10`.’ Reply: ‘`192.168.10.20` is at PC B's MAC.’ The request is broadcast from PC A through the switch to PC B; the reply is sent from PC B through the switch back to PC A. Afterward, PC A can reuse the cached mapping until it is no longer available or valid.",
      technicalPoints: [
        "ARP request: Ethernet broadcast, because the target MAC is not already available to the requester.",
        "ARP reply: normally a unicast response that returns through the local switch to the requester.",
        "The ARP cache stores a temporary IPv4-to-MAC mapping that later packets may reuse.",
      ],
      diagram: {
        kind: "arp",
        label: "ARP request and ARP reply",
        caption:
          "The broadcast request travels PC A → switch → PC B. The unicast reply returns PC B → switch → PC A; it does not use a direct PC-to-PC link.",
      },
      check: {
        id: "arp-purpose",
        question: "What problem does ARP solve in this Ethernet LAN?",
        options: [
          "It maps a local IPv4 address to a MAC address",
          "It encrypts every Ethernet frame",
          "It chooses a path through several routers",
        ],
        correctIndex: 0,
        feedback: [
          "ARP resolves the local IPv4-to-MAC mapping that Ethernet needs when PC A does not already have the mapping cached.",
          "ARP identifies a local interface; it does not encrypt every Ethernet frame. Encryption is a separate function.",
          "ARP is not a routing protocol. A router can use its own forwarding information, while ARP resolves a link-layer neighbor on a local link.",
        ],
      },
    },
    {
      id: "icmp-ping",
      number: "07",
      eyebrow: "Test the path",
      title: "ICMP ping",
      simple:
        "Ping is a small question and answer. PC A sends an ICMP Echo Request to PC B. If PC B can receive and answer it, PC B sends an ICMP Echo Reply back. Before the first request, ARP may be needed if PC A does not have PC B's MAC cached; a later ping may reuse that cache. The result still depends on the link, Ethernet forwarding, and IPv4 delivery.",
      technical:
        "For IPv4, an ICMP Echo Request is carried inside an IPv4 packet, which is then carried inside an Ethernet frame. In this local example, ARP supplies the destination MAC before the request only when PC A lacks a usable cached mapping. PC B receives the request and returns an ICMP Echo Reply, also through the local Ethernet path. The word ‘ping’ describes the diagnostic exchange; it does not replace Ethernet, ARP, or IPv4 underneath it.",
      analogy:
        "It is like knocking on a neighbor's door and asking them to knock back. First you need the correct building and door, then the person must hear you and choose to answer. The knock-back confirms more than just that a name exists in an address book.",
      practical:
        "When PC A's ARP cache is empty, put the events in order: ARP request, ARP reply, ICMP Echo Request, then ICMP Echo Reply. On a later ping, PC A may reuse the cached ARP mapping, so no new ARP request appears and the visible exchange can be shorter even though the same layers still matter.",
      technicalPoints: [
        "ICMP Echo Request and Echo Reply are messages inside IPv4 packets.",
        "Ethernet frames carry those packets across the local switch in both directions.",
        "A successful ping is evidence that several layers worked together; it is not proof that every network service works.",
      ],
      diagram: {
        kind: "ping",
        label: "ARP when needed, then the ICMP exchange",
        caption:
          "The request travels PC A → switch → PC B, and the reply returns PC B → switch → PC A. ARP appears only when the MAC mapping is missing or unusable; this diagram is not executing packets or making a real ping request.",
      },
      check: {
        id: "ping-stack",
        question: "Which order best describes the first successful ping in this lesson?",
        options: [
          "ICMP Echo Reply, then ARP request, then switch learning",
          "ARP request/reply, then ICMP Echo Request/Reply",
          "DNS lookup, then a router route, then a TCP handshake",
        ],
        correctIndex: 1,
        feedback: [
          "The reply cannot come first: PC A must have a usable local destination MAC before it can send the ICMP request. ARP request/reply is the setup step when that mapping is missing.",
          "This order describes the first ping when PC A's ARP cache does not already contain PC B's MAC. A later ping may reuse the cache and skip a new ARP request.",
          "DNS, routers, and TCP are not required for this direct two-PC ICMP exchange. The lesson is about ARP, Ethernet, IPv4, and ICMP on one LAN.",
        ],
      },
    },
    {
      id: "troubleshooting",
      number: "08",
      eyebrow: "When the answer is no",
      title: "Troubleshooting failures",
      simple:
        "Do not guess. Check the path in layers. Is the cable or interface connected? Are the IPv4 settings sensible? Did ARP find the other PC? Did the switch learn and forward the frame? Only then ask whether the ping message itself was answered.",
      technical:
        "A wrong IPv4 address or subnet mask can make PC A classify PC B as a remote destination. In this two-PC topology there is no router or default gateway, so PC A cannot complete that decision. Other failures have different evidence: a down link prevents frame delivery, an ARP miss prevents IPv4 encapsulation, and a missing ICMP reply occurs after the lower layers have delivered the request.",
      analogy:
        "Troubleshooting is like checking a delivery: first confirm the road is open, then confirm the street and house number, then ask the local desk for the resident's name, and only then investigate why the resident did not answer. Starting at the last step wastes time.",
      practical:
        "Give PC A `192.168.10.10/24` and PC B the mistaken `192.168.20.20/24`. PC A sees a different network and has no gateway in this lesson, so the ping cannot work. Repair PC B to an address in the intended local subnet, then test the ping again; ARP will run if PC A still lacks a usable MAC mapping, but a cached entry may be reused.",
      technicalPoints: [
        "Layer 1/link check: both Ethernet interfaces and links must be available.",
        "IPv4 check: addresses and subnet masks must describe the intended local network.",
        "Ethernet/ARP check: the request, reply, MAC learning, and cache should be observable.",
        "ICMP check: only after the lower layers deliver the request should you analyze the echo reply.",
      ],
      diagram: {
        kind: "troubleshooting",
        label: "A layer-by-layer troubleshooting order",
        caption:
          "The checklist is a reasoning aid. It does not diagnose a live network or run a repair automatically.",
      },
      check: {
        id: "troubleshooting-order",
        question:
          "If PC A has `192.168.10.10/24` and PC B has `192.168.20.20/24`, what is the first important issue in this topology?",
        options: [
          "The PCs are configured for different IPv4 networks and there is no router",
          "The switch must know a DNS server before it can forward frames",
          "ICMP always requires a TCP handshake first",
        ],
        correctIndex: 0,
        feedback: [
          "The addresses are in different IPv4 networks when both use /24. With no router or default gateway in this topology, fix the IPv4 configuration before investigating ICMP.",
          "DNS is not needed for the switch to forward an Ethernet frame between these PCs. The immediate problem is the mismatched IPv4 network and missing router.",
          "ICMP Echo uses IPv4 directly; it does not require a TCP handshake. Check the IPv4 network relationship and available path first.",
        ],
      },
    },
  ],
};
