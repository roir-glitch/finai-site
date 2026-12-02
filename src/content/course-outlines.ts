// Public outline of each course for its product page: summary, outcomes and module titles,
// taken from the course plans that the lessons were written from (2026-11-29).
// Marketing copy only: lesson scripts and quizzes are never in this repo.

export interface CourseOutline {
  summary: string;
  outcomes: readonly string[];
  modules: readonly { title: string; lessons: number }[];
}

export const courseOutlines: Record<string, CourseOutline> = {
  "ai-automation-playbook": {
    "summary": "Learn to spot repetitive work, map it as a clear process, and turn it into reliable automated workflows using no-code and low-code platforms. You will add AI steps that classify, summarize, extract and draft, and you will learn to test, secure and maintain your automations so they keep working after you build them.",
    "outcomes": [
      "Identify repetitive tasks that are good candidates for automation and map them as step-by-step processes",
      "Explain triggers, actions, filters, branches, loops and schedules, and combine them into multi-step workflows",
      "Connect everyday apps to a no-code automation platform and pass data safely between them",
      "Add AI steps that classify, summarize, extract information and draft text, using prompts written for automation",
      "Apply ready-made playbooks for email, leads, meetings, support, content, reporting and files",
      "Test, monitor and secure workflows, with human approval steps where mistakes would be costly",
      "Measure the value of your automations and plan a realistic roadmap for growing them"
    ],
    "modules": [
      {
        "title": "Automation Foundations",
        "lessons": 7
      },
      {
        "title": "Your Automation Toolkit",
        "lessons": 7
      },
      {
        "title": "Workflow Logic",
        "lessons": 7
      },
      {
        "title": "Adding AI to Your Workflows",
        "lessons": 8
      },
      {
        "title": "Practical Automation Playbooks",
        "lessons": 8
      },
      {
        "title": "Reliability, Safety and Responsible AI",
        "lessons": 7
      },
      {
        "title": "Scaling Up and Next Steps",
        "lessons": 6
      }
    ]
  },
  "ai-for-business-strategy": {
    "summary": "This course shows you how to turn AI from a buzzword into a practical part of your business strategy. You will learn to find and prioritize AI opportunities, prepare your data, run pilots that scale, manage risk, and lead the organizational change that makes AI stick, using practical frameworks and clearly illustrative example cases.",
    "outcomes": [
      "Explain in plain terms what predictive, generative and automation AI can and cannot do for a business",
      "Identify, frame and prioritize AI opportunities across your value chain using an impact and feasibility lens",
      "Assess whether your data, systems and teams are ready for a given AI use case",
      "Design a pilot with clear baselines, success metrics and human review, and plan the path to production",
      "Recognize the main AI risks, including bias, inaccurate output, security and vendor risk, and set up proportionate governance",
      "Choose an operating model and change plan that helps people adopt AI responsibly",
      "Build a phased AI strategy roadmap and communicate its value to leadership"
    ],
    "modules": [
      {
        "title": "Foundations: What AI Means for Strategy",
        "lessons": 7
      },
      {
        "title": "Finding and Prioritizing AI Opportunities",
        "lessons": 7
      },
      {
        "title": "Data and Systems Foundations",
        "lessons": 7
      },
      {
        "title": "Practical Integration Frameworks",
        "lessons": 8
      },
      {
        "title": "AI Across Business Functions: Illustrative Cases",
        "lessons": 8
      },
      {
        "title": "Risk, Ethics and Governance",
        "lessons": 7
      },
      {
        "title": "Leading the AI-Enabled Organization",
        "lessons": 6
      }
    ]
  },
  "ai-for-healthcare-innovation": {
    "summary": "This course gives non-clinicians a practical, intermediate-level understanding of how AI is used across healthcare: in diagnostics, medical imaging, drug discovery, patient care and hospital operations. You will learn how health data works, how medical AI is evaluated, and how regulation, privacy, bias and safety shape what can responsibly be built. It is an educational overview and does not provide medical advice.",
    "outcomes": [
      "Explain core AI and machine learning concepts and how they map onto real healthcare problems.",
      "Describe the main types of health data, the standards that connect them and their common quality problems.",
      "Interpret diagnostic performance measures such as sensitivity, specificity and predictive values, and explain why prevalence matters.",
      "Outline how AI is applied in medical imaging, drug discovery, clinical trials, patient care and operations.",
      "Identify, in general terms, the regulatory, privacy, bias and safety questions that every healthcare AI tool must answer.",
      "Assess a healthcare AI idea for workflow fit, evidence needs, monitoring and responsible deployment."
    ],
    "modules": [
      {
        "title": "Foundations: AI and the Healthcare Landscape",
        "lessons": 7
      },
      {
        "title": "Health Data: The Raw Material",
        "lessons": 7
      },
      {
        "title": "Medical Imaging and Diagnostics",
        "lessons": 8
      },
      {
        "title": "Drug Discovery and the Life Sciences",
        "lessons": 7
      },
      {
        "title": "Patient Care, Language AI and Operations",
        "lessons": 8
      },
      {
        "title": "Responsible AI: Regulation, Privacy, Bias and Safety",
        "lessons": 8
      },
      {
        "title": "From Idea to Impact",
        "lessons": 5
      }
    ]
  },
  "ai-fundamentals-the-complete-guide": {
    "summary": "This course gives you a clear, jargon-free understanding of how artificial intelligence works, from the basic idea of learning from data to neural networks, natural language processing and generative AI. By the end you will be able to explain the core concepts in your own words, recognise what a given AI system can and cannot do, and judge AI tools and claims with a critical, responsible eye.",
    "outcomes": [
      "Explain in plain language what artificial intelligence and machine learning are and how they differ from traditional software",
      "Describe the main types of machine learning and how models are trained, tested and evaluated",
      "Explain how neural networks and deep learning work without needing maths or code",
      "Describe how natural language processing and large language models turn text into numbers and generate language",
      "Recognise the main kinds of generative AI and perception systems, and use prompting and verification habits effectively",
      "Identify common risks of AI, including bias, privacy issues, hallucinations and misuse, and apply simple questions to evaluate AI claims"
    ],
    "modules": [
      {
        "title": "What AI Really Is",
        "lessons": 7
      },
      {
        "title": "How Machines Learn",
        "lessons": 8
      },
      {
        "title": "Neural Networks and Deep Learning",
        "lessons": 8
      },
      {
        "title": "Natural Language Processing",
        "lessons": 8
      },
      {
        "title": "Generative AI and Machine Perception",
        "lessons": 7
      },
      {
        "title": "AI in the Real World",
        "lessons": 6
      },
      {
        "title": "Responsible AI and Your Next Steps",
        "lessons": 6
      }
    ]
  },
  "ai-powered-marketing": {
    "summary": "Learn how to use AI tools for content creation, audience targeting, personalization, and campaign optimization, step by step and without any coding. You will finish able to plan, run, and measure an AI-assisted campaign while respecting consent and privacy, disclosing AI-generated content, and avoiding deceptive practices.",
    "outcomes": [
      "Explain in plain language what AI tools can and cannot do across the marketing funnel",
      "Write clear prompts and use a brand voice guide to produce on-brand drafts for blogs, social posts, emails, and visuals",
      "Segment audiences and use AI-assisted ad targeting with first-party data collected with proper consent",
      "Design personalized emails, website experiences, and automated customer journeys that stay helpful rather than intrusive",
      "Set goals, run A/B tests, and read campaign results with AI assistance to improve performance",
      "Apply responsible-use practices: consent, data minimization, disclosure of AI-generated content, bias checks, and no deceptive tactics",
      "Build a simple AI marketing workflow and team use policy, and plan a complete AI-assisted campaign"
    ],
    "modules": [
      {
        "title": "Foundations of AI in Marketing",
        "lessons": 7
      },
      {
        "title": "Responsible AI Marketing: Consent, Privacy, and Disclosure",
        "lessons": 7
      },
      {
        "title": "AI for Content Creation",
        "lessons": 9
      },
      {
        "title": "Understanding and Targeting Your Audience",
        "lessons": 7
      },
      {
        "title": "Personalization That Helps",
        "lessons": 7
      },
      {
        "title": "Campaign Optimization and Measurement",
        "lessons": 7
      },
      {
        "title": "Putting It All Together",
        "lessons": 6
      }
    ]
  },
  "ai-product-management": {
    "summary": "Lead AI-powered product development from the first idea to a healthy live feature. You will learn practical frameworks for scoping AI opportunities, shaping data strategy, choosing metrics, working with data scientists and engineers, designing for uncertainty, managing risk, and shipping and operating machine learning and generative AI features.",
    "outcomes": [
      "Explain how AI features differ from deterministic software and what that means for product decisions",
      "Scope an AI opportunity by assessing user value, feasibility, data needs and the cost of errors",
      "Translate business goals into model metrics, thresholds and evaluation plans for both predictive and generative AI",
      "Choose sensibly between baselines, prompting, retrieval and fine-tuning, and plan work under experimental uncertainty",
      "Design user experiences that set expectations, handle errors gracefully and calibrate user trust",
      "Identify fairness, safety, privacy and compliance risks and build reviews and guardrails into the process",
      "Launch AI features in stages, monitor them in production and run a continuous improvement loop"
    ],
    "modules": [
      {
        "title": "Foundations of AI Products",
        "lessons": 7
      },
      {
        "title": "Discovering and Scoping AI Opportunities",
        "lessons": 7
      },
      {
        "title": "Data Strategy for AI Products",
        "lessons": 7
      },
      {
        "title": "Metrics and Evaluation",
        "lessons": 8
      },
      {
        "title": "Building with Engineering and Data Science",
        "lessons": 7
      },
      {
        "title": "Designing the AI User Experience",
        "lessons": 6
      },
      {
        "title": "Responsible AI and Risk Management",
        "lessons": 4
      },
      {
        "title": "Launching and Operating AI Features",
        "lessons": 4
      }
    ]
  },
  "computer-vision-handbook": {
    "summary": "This course takes you from how images are stored as numbers, through convolutional networks and vision transformers, to object detection, segmentation and deployment. You will be able to choose, train, evaluate and ship computer vision models, and reason about the maths and architecture behind each design decision. Every module ends with a practical project described step by step in words.",
    "outcomes": [
      "Explain how images are represented and apply classical operations such as filtering, feature matching and homographies",
      "Describe the maths of convolution, backpropagation, normalization and attention as they apply to vision models",
      "Compare major classification architectures, from residual networks to vision transformers, and choose one for a given constraint",
      "Train, fine-tune, debug and evaluate image models with sound data practices and appropriate metrics",
      "Design and evaluate object detectors, including anchors, non-maximum suppression, feature pyramids and mean average precision",
      "Build segmentation, keypoint and depth pipelines and understand the camera geometry behind them",
      "Plan the deployment of a vision system, including compression, monitoring, robustness and responsible use"
    ],
    "modules": [
      {
        "title": "Image Foundations and Classical Vision",
        "lessons": 8
      },
      {
        "title": "Neural Networks for Images",
        "lessons": 7
      },
      {
        "title": "Image Classification Architectures",
        "lessons": 7
      },
      {
        "title": "Training Like a Practitioner",
        "lessons": 8
      },
      {
        "title": "Object Detection",
        "lessons": 9
      },
      {
        "title": "Segmentation, Keypoints and 3D",
        "lessons": 6
      },
      {
        "title": "Beyond Still Images and Into Production",
        "lessons": 5
      }
    ]
  },
  "creative-ai-art-music-design": {
    "summary": "Learn how to use AI tools as creative partners for visual art, music composition and graphic design, with you staying in charge of every decision. By the end you will be able to plan a creative brief, write clear prompts, refine and edit AI output, and combine art, music and design into a finished project. You will also understand copyright, licensing and attribution in general terms, and how to work respectfully and responsibly.",
    "outcomes": [
      "Explain in plain language how generative AI produces images, music and design ideas, and where its limits are",
      "Write structured prompts that control subject, composition, light, color, mood and medium in AI images",
      "Refine AI images with variations, reference images, inpainting, upscaling and traditional editing",
      "Use AI music tools to sketch, arrange and polish short pieces for videos, podcasts and personal projects",
      "Apply core design principles to AI-assisted logos, palettes, layouts, mockups and accessible graphics",
      "Describe copyright, licensing, attribution and disclosure in general terms and know when to seek qualified advice",
      "Plan and document an end-to-end creative AI workflow and portfolio project that shows your own process"
    ],
    "modules": [
      {
        "title": "Foundations of Creative AI",
        "lessons": 7
      },
      {
        "title": "Prompting for Visual Art",
        "lessons": 8
      },
      {
        "title": "Developing and Refining AI Images",
        "lessons": 7
      },
      {
        "title": "AI for Music Composition",
        "lessons": 8
      },
      {
        "title": "AI for Graphic Design",
        "lessons": 8
      },
      {
        "title": "Copyright, Licensing and Responsible Use",
        "lessons": 6
      },
      {
        "title": "Creative Workflows and Your Portfolio",
        "lessons": 6
      }
    ]
  },
  "data-science-with-python-ai": {
    "summary": "Build powerful data pipelines and predictive models using Python, pandas, and modern AI tools. You will learn to load, clean, explore and visualize real-world data, apply core statistics, train and evaluate machine learning models with scikit-learn, and turn your work into reliable, repeatable pipelines. Along the way you will use AI assistants and language models as practical helpers while learning how to check their output.",
    "outcomes": [
      "Set up a Python data environment and work productively in notebooks and scripts",
      "Load, clean, reshape, merge and aggregate data with pandas",
      "Explore data systematically and communicate findings with clear charts",
      "Apply core statistical ideas such as sampling, hypothesis tests, confidence intervals and A/B tests",
      "Train, tune and honestly evaluate regression, classification and clustering models with scikit-learn",
      "Build repeatable data pipelines with validation, leakage prevention, automation and model versioning",
      "Use AI coding assistants, language models and embeddings responsibly within a data workflow"
    ],
    "modules": [
      {
        "title": "Python Foundations for Data Work",
        "lessons": 7
      },
      {
        "title": "Data Wrangling with pandas",
        "lessons": 9
      },
      {
        "title": "Exploratory Analysis and Visualization",
        "lessons": 6
      },
      {
        "title": "Statistics for Data Science",
        "lessons": 6
      },
      {
        "title": "Machine Learning Fundamentals with scikit-learn",
        "lessons": 10
      },
      {
        "title": "Building Reliable Data Pipelines",
        "lessons": 7
      },
      {
        "title": "Modern AI Tools in the Data Workflow",
        "lessons": 5
      }
    ]
  },
  "deep-learning-architecture-2": {
    "summary": "This course takes you from the mathematics of a single layer to the design of modern deep learning systems. You will learn how convolutional networks, recurrent networks, transformers and generative models are built, why each design choice exists, and how training dynamics, normalization and scaling shape what an architecture can learn. By the end you will be able to read an architecture diagram, reason about its shapes, gradients and costs, and design or adapt a network for a new problem.",
    "outcomes": [
      "Explain forward and backward passes in terms of tensors, the chain rule and computational graphs",
      "Diagnose and control training dynamics using initialization, normalization, optimizers and learning rate schedules",
      "Design convolutional networks and compute output shapes, parameter counts and receptive fields",
      "Describe how recurrent networks, gated cells and attention model sequences, and where each one struggles",
      "Derive scaled dot-product and multi-head attention in words and assemble a complete transformer block",
      "Compare autoencoders, variational autoencoders, adversarial networks and diffusion models as generative architectures",
      "Choose fine-tuning, compression and scaling strategies that fit a given compute and data budget"
    ],
    "modules": [
      {
        "title": "Mathematical Foundations of Deep Networks",
        "lessons": 7
      },
      {
        "title": "Optimization and Training Dynamics",
        "lessons": 8
      },
      {
        "title": "Convolutional Neural Networks",
        "lessons": 8
      },
      {
        "title": "Recurrent Networks and Early Attention",
        "lessons": 7
      },
      {
        "title": "Transformers",
        "lessons": 9
      },
      {
        "title": "Generative and Specialized Architectures",
        "lessons": 6
      },
      {
        "title": "Adapting, Scaling and Designing Systems",
        "lessons": 5
      }
    ]
  },
  "generative-ai-from-gpt-to-diffusion": {
    "summary": "This course explains the technology behind modern chat assistants and image generators, from the neural network basics up to transformers, large language models and diffusion models. By the end you will be able to explain how text and image generators are built, trained and steered, and choose a sensible generative approach for a practical problem.",
    "outcomes": [
      "Explain what makes a model generative and how it differs from a discriminative model",
      "Describe how neural networks learn through loss functions, gradients and backpropagation",
      "Walk through how a transformer turns tokens into a next-token prediction using attention",
      "Explain how large language models are pretrained, fine-tuned and aligned with human feedback",
      "Apply prompting, retrieval and tool use to get more reliable results from language models",
      "Describe how autoencoders, GANs and diffusion models generate images, including latent diffusion and guidance",
      "Recognise the main risks and limits of generative AI and evaluate outputs critically"
    ],
    "modules": [
      {
        "title": "Foundations of Generative Modeling",
        "lessons": 7
      },
      {
        "title": "Neural Network Essentials",
        "lessons": 7
      },
      {
        "title": "Transformers and Language Models",
        "lessons": 9
      },
      {
        "title": "Training and Aligning Large Language Models",
        "lessons": 8
      },
      {
        "title": "Working with Language Models in Practice",
        "lessons": 6
      },
      {
        "title": "From Autoencoders and GANs to Diffusion",
        "lessons": 7
      },
      {
        "title": "Steering Image Models, Multimodality and Responsible Use",
        "lessons": 6
      }
    ]
  },
  "machine-learning-decoded": {
    "summary": "A hands-on guide to understanding and implementing machine learning algorithms in real-world scenarios. You will learn how the core algorithms work, how to prepare data and evaluate models honestly, and how to take a model from a first experiment to a monitored system in production.",
    "outcomes": [
      "Explain how supervised and unsupervised learning algorithms learn from data, in plain language and in step-by-step pseudocode",
      "Prepare real-world data with a reproducible pipeline that handles missing values, categories, scaling and leakage",
      "Train, tune and compare regression and classification models using cross-validation and the right metrics",
      "Use decision trees, random forests and gradient boosting, and interpret what drives their predictions",
      "Apply clustering, dimensionality reduction and anomaly detection to unlabeled data",
      "Describe how neural networks are trained and when to choose them over classical models",
      "Plan, deploy and monitor a machine learning system responsibly"
    ],
    "modules": [
      {
        "title": "Foundations of Machine Learning",
        "lessons": 7
      },
      {
        "title": "Preparing Data for Learning",
        "lessons": 7
      },
      {
        "title": "Regression and Model Generalization",
        "lessons": 7
      },
      {
        "title": "Classification and Evaluation",
        "lessons": 8
      },
      {
        "title": "Trees, Ensembles and Tuning",
        "lessons": 6
      },
      {
        "title": "Unsupervised Learning",
        "lessons": 6
      },
      {
        "title": "Neural Networks and Deep Learning",
        "lessons": 5
      },
      {
        "title": "Machine Learning in the Real World",
        "lessons": 4
      }
    ]
  },
  "natural-language-processing": {
    "summary": "Build text analysis pipelines, chatbots, and language understanding systems from scratch. You will move from raw text and classical statistical models through word embeddings, recurrent networks and transformers, and finish by designing, evaluating and deploying retrieval-backed conversational systems.",
    "outcomes": [
      "Design a text preprocessing and tokenization pipeline suited to a given language task and dataset",
      "Explain and implement classical models such as TF-IDF, n-gram language models, Naive Bayes and Hidden Markov Models",
      "Describe how word embeddings, recurrent networks and attention are trained, including the underlying maths in words",
      "Explain the transformer architecture and choose between pretraining, fine-tuning and parameter-efficient adaptation",
      "Build language understanding applications such as classification, entity extraction, semantic search, question answering and summarization",
      "Architect a chatbot that combines retrieval, a language model and dialogue management, and evaluate it rigorously",
      "Identify bias, privacy and safety risks in NLP systems and plan monitoring for production"
    ],
    "modules": [
      {
        "title": "Foundations of Language Data",
        "lessons": 7
      },
      {
        "title": "Classical Representations and Statistical Models",
        "lessons": 8
      },
      {
        "title": "Word Embeddings and Neural Foundations",
        "lessons": 7
      },
      {
        "title": "Sequence Models and Attention",
        "lessons": 7
      },
      {
        "title": "Transformers and Pretrained Language Models",
        "lessons": 8
      },
      {
        "title": "Language Understanding Applications",
        "lessons": 7
      },
      {
        "title": "Chatbots and Production NLP Systems",
        "lessons": 6
      }
    ]
  },
  "prompt-engineering-mastery": {
    "summary": "This course teaches you, step by step, how to write prompts that get clear, accurate and useful results from large language models. You will learn how these models read your words, how to structure requests, how to use examples and step-by-step reasoning, and how to test and improve prompts for everyday writing, research and work tasks, safely and responsibly.",
    "outcomes": [
      "Explain in plain words how a large language model turns a prompt into a response, and why results can vary",
      "Write clear prompts that state the task, context, audience, tone, constraints and output format",
      "Use examples, step-by-step reasoning and prompt chains to handle harder or multi-part tasks",
      "Diagnose weak outputs and improve prompts through small, tested changes and a simple quality rubric",
      "Apply prompting to common tasks such as writing, summarizing, research, analysis, extraction and tutoring",
      "Write system prompts for assistants and work with images and files as part of a prompt",
      "Recognize risks such as made-up facts, prompt injection, privacy leaks and bias, and reduce them in practice"
    ],
    "modules": [
      {
        "title": "How Language Models Read Your Prompt",
        "lessons": 7
      },
      {
        "title": "The Building Blocks of a Clear Prompt",
        "lessons": 8
      },
      {
        "title": "Structuring Prompts and Outputs",
        "lessons": 7
      },
      {
        "title": "Examples and Reasoning",
        "lessons": 7
      },
      {
        "title": "Testing, Iterating and Troubleshooting",
        "lessons": 7
      },
      {
        "title": "Prompting for Everyday Tasks",
        "lessons": 8
      },
      {
        "title": "Assistants, Safety and Responsible Use",
        "lessons": 6
      }
    ]
  },
  "robotics-ai-integration": {
    "summary": "This course shows how artificial intelligence is connected to physical machines, from the mathematics of motion and perception to learning-based control, autonomous vehicles and smart manufacturing. You will learn to reason about a complete robotic system as an architecture, explain the trade-offs between classical and learned components, and describe how safety and standards shape what can be deployed.",
    "outcomes": [
      "Explain the sense-think-act architecture of a robot and the role of kinematics, dynamics and control rates.",
      "Describe how perception pipelines turn raw sensor data into estimates with quantified uncertainty, including sensor fusion and filtering.",
      "Compare localization, mapping, planning and model predictive control methods and choose between them for a given task.",
      "Explain imitation learning, reinforcement learning, sim-to-real transfer and vision-language-action models in words and mathematics.",
      "Map the components of an autonomous driving stack and a smart manufacturing cell, including how they integrate with existing systems.",
      "Describe, in general terms, how functional safety, safety standards, verification of learned components and cybersecurity apply to AI-enabled robots.",
      "Plan a staged path from a robotics prototype to a monitored production deployment."
    ],
    "modules": [
      {
        "title": "Foundations of Embodied AI",
        "lessons": 7
      },
      {
        "title": "Perception and State Estimation",
        "lessons": 8
      },
      {
        "title": "Localization, Mapping and Motion Planning",
        "lessons": 7
      },
      {
        "title": "Learning for Robot Control",
        "lessons": 8
      },
      {
        "title": "Autonomous Vehicles and Mobile Robots",
        "lessons": 7
      },
      {
        "title": "Smart Manufacturing",
        "lessons": 7
      },
      {
        "title": "Safety, Standards and Deployment",
        "lessons": 6
      }
    ]
  },
  "the-ethics-of-artificial-intelligence": {
    "summary": "This course walks you through the moral questions raised by artificial intelligence, from bias and privacy to accountability, safety and the wider effects on society. By the end you will be able to spot ethical risks in an AI system, describe them in clear language, weigh different perspectives fairly, and suggest practical steps toward more responsible design and use.",
    "outcomes": [
      "Explain in plain language how AI systems learn from data and why that creates ethical questions",
      "Use common ethical frameworks and responsible AI principles to reason about an AI system",
      "Identify sources of bias and describe how different definitions of fairness can conflict",
      "Recognize privacy risks in AI, including inference and surveillance, and name techniques that reduce them",
      "Describe what transparency, explainability, human oversight and accountability look like in practice",
      "Assess safety, misuse and societal impacts of AI across areas such as work, health, finance and public services",
      "Outline the main approaches to governing AI and the practical steps organizations and individuals can take to act responsibly"
    ],
    "modules": [
      {
        "title": "Foundations of AI Ethics",
        "lessons": 7
      },
      {
        "title": "Bias and Fairness",
        "lessons": 8
      },
      {
        "title": "Privacy and Personal Data",
        "lessons": 7
      },
      {
        "title": "Transparency, Oversight and Accountability",
        "lessons": 7
      },
      {
        "title": "Safety, Reliability and Misuse",
        "lessons": 7
      },
      {
        "title": "AI Across Society",
        "lessons": 8
      },
      {
        "title": "Governance and Responsible Innovation",
        "lessons": 6
      }
    ]
  }
};

/** Average narrated lesson ≈ 3.6 min (measured from the 800 MP3s) → about 3 hours per course. */
export const lessonsPerCourse = 50;
