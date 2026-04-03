import ipaddress


class AzureProbeHostMiddleware:
    """Rewrite Azure link-local probe Host headers before ALLOWED_HOSTS checks."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        host = request.META.get('HTTP_HOST', '')
        host_only = host.split(':', 1)[0]

        try:
            ip = ipaddress.ip_address(host_only)
            if ip.version == 4 and ip.is_link_local:
                server_name = request.META.get('SERVER_NAME')
                if server_name:
                    request.META['HTTP_HOST'] = server_name
        except ValueError:
            pass

        return self.get_response(request)