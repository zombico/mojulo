"""Only educational productions carry the persistent corner credit."""
def show_watermark(cut):
    return cut.get('production') in ('science', 'explainer')
