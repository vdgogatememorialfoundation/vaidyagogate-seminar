self.__BUILD_MANIFEST = {
  "__rewrites": {
    "afterFiles": [],
    "beforeFiles": [
      {
        "source": "/api/:path*"
      },
      {
        "source": "/uploads/:path*"
      },
      {
        "source": "/certificate/:path*"
      },
      {
        "source": "/js/:path*"
      },
      {
        "source": "/css/:path*"
      }
    ],
    "fallback": [
      {
        "source": "/:path*"
      }
    ]
  },
  "sortedPages": [
    "/_app",
    "/_error"
  ]
};self.__BUILD_MANIFEST_CB && self.__BUILD_MANIFEST_CB()