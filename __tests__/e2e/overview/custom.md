<script setup>
import { useData } from 'vitepress'

const { theme } = useData()
</script>

# Custom Items

<Overview :items="theme.sidebar['/overview/'][1].items" />

## Flat

[[overview link="/overview/concepts/" depth=1 exclude="/overview/concepts/deploy"]]
