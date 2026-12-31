import { useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/ShoppingCartContext.jsx';
import { safeReturnPath } from '../context/CustomerAuthContext.jsx';

/**
 * What happens right after a customer logs in or registers:
 *  1. the bag in this browser is combined with the bag saved in the account (nothing is lost),
 *  2. the customer goes back to the page they came from (?from=/product/...),
 *  3. if they were checking out (?next=checkout), the checkout opens again.
 */
export default function useFinishCustomerLogin() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { bag, mergeBagWithAccount, openBag, showToast } = useStore();

  return async (customer, greeting) => {
    const res = await mergeBagWithAccount(customer.id);
    const next = params.get('next');
    const from = safeReturnPath(params.get('from'), '');
    const itemCount = res ? (res.items || []).length : bag.length;

    navigate(from || (next === 'checkout' ? '/shop' : '/account'), { replace: true });

    if (next === 'checkout') openBag(itemCount > 0 ? 'checkout' : 'bag');

    const changed = res && (res.removed > 0 || res.reduced > 0);
    showToast(
      changed
        ? `${greeting} Some bag items were updated to match available stock.`
        : greeting
    );
  };
}
