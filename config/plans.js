const plans = {
  free: {
    name: "Free",
    enabled: true,
    videoCredits: 5,
    maxVideoDuration: 15,
    features: [
      "Basic AI video generation",
      "Basic voice generation",
      "Project saving"
    ]
  },

  basic: {
    name: "Basic",
    enabled: false,
    videoCredits: 0,
    maxVideoDuration: 60,
    features: [
      "AI video generation",
      "Image to video",
      "Voice generation",
      "Basic editing"
    ]
  },

  pro: {
    name: "Pro",
    enabled: false,
    videoCredits: 0,
    maxVideoDuration: 180,
    features: [
      "Advanced AI video generation",
      "Multiple voice styles",
      "Character consistency",
      "Advanced editing",
      "Thumbnail generation"
    ]
  },

  premium: {
    name: "Premium",
    enabled: false,
    videoCredits: 0,
    maxVideoDuration: 300,
    features: [
      "All Pro features",
      "Up to 5-minute videos",
      "Advanced AI tools",
      "Priority generation"
    ]
  }
};

module.exports = plans;
